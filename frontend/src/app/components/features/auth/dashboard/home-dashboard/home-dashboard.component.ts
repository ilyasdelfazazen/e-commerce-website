import { Component, OnDestroy, OnInit } from '@angular/core';
import { ProductService } from '../../../../../core/services/product/product.service';
import { environment } from '../../../../../../environments/environment';
import { Chart, ChartConfiguration, registerables } from 'chart.js';
import {
  ChoroplethController,
  GeoFeature,
  ColorScale,
  ProjectionScale,
} from 'chartjs-chart-geo';

// OpenLayers imports
import Map from 'ol/Map';
import View from 'ol/View';
import TileLayer from 'ol/layer/Tile';
import OSM from 'ol/source/OSM';
import { fromLonLat } from 'ol/proj';
import Feature from 'ol/Feature';
import Point from 'ol/geom/Point';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import { Circle as CircleStyle, Fill, Stroke, Style } from 'ol/style';
import Overlay from 'ol/Overlay';

// Register Chart.js components
Chart.register(
  ...registerables,
  ChoroplethController,
  GeoFeature,
  ColorScale,
  ProjectionScale
);

interface LocationData {
  city: string;
  quartier?: string;
  latitude: number;
  longitude: number;
  views: number;
}

interface ViewsByCity {
  city: string;
  quartier?: string;
  country: string;
  views: number;
}

interface ViewsByCountry {
  country: string;
  views: number;
}

interface MonthlyData {
  month: string;
  views: number;
  buyClicks: number;
  conversionRate: number;
}

@Component({
  selector: 'app-home-dashboard',
  templateUrl: './home-dashboard.component.html',
  styleUrl: './home-dashboard.component.scss',
})
export class HomeDashboardComponent implements OnInit, OnDestroy {
  public readonly apiUpload = `${environment.uploadUrl}/product/images/`;

  // Statistics
  total_Views: number = 0;
  total_Buy_Clicks: number = 0;
  total_Cart_Additions: number = 0;
  total_Products: number = 0;
  total_Activated_Products: number = 0;
  conversionRate: string = '0.00';

  // Top Products
  TopViewedProducts: any[] = [];
  TopBuyClickedProducts: any[] = [];
  TopCartAddedProducts: any[] = [];

  // Charts
  viewsChart: Chart | null = null;
  buyClicksChart: Chart | null = null;
  conversionChart: Chart | null = null;
  worldMapChart: Chart | null = null;

  // Data
  monthlyData: MonthlyData[] = [];
  selectedDays = 30;
  viewsByCountry: ViewsByCountry[] = [];
  viewsByCity: ViewsByCity[] = [];

  // Morocco Map
  moroccoMap: Map | null = null;
  moroccoDetails: LocationData[] = [];
  vectorSource: VectorSource | null = null;
  vectorLayer: VectorLayer<any> | null = null;
  popupOverlay: Overlay | null = null;

  constructor(private _product: ProductService) {}

  ngOnInit(): void {
    this.loadStatistics();
    this.loadTopProducts();
    this.loadCharts();
    this.loadMonthlyData();
    this.loadLocationAnalytics();
    this.loadMoroccoAnalytics();
  }

  ngOnDestroy(): void {
    this.destroyCharts();
    this.destroyMap();
  }

  // ========== INITIALIZATION METHODS ==========

  private loadStatistics(): void {
    this._product.getTotalStatistics().subscribe({
      next: (data: any) => {
        this.total_Views = data.totalViews || 0;
        this.total_Buy_Clicks = data.totalBuyClicks || 0;
        this.total_Cart_Additions = data.totalCartAdditions || 0;
        this.total_Products = data.totalProducts || 0;
        this.total_Activated_Products = data.totalActivatedProducts || 0;
        this.conversionRate = data.totalViews > 0
          ? ((data.totalBuyClicks / data.totalViews) * 100).toFixed(2)
          : '0.00';
      },
      error: (error) => console.error('Error loading statistics:', error)
    });
  }

  private loadTopProducts(): void {
    this._product.getTopViewedProducts().subscribe({
      next: (products: any) => this.TopViewedProducts = products || [],
      error: (error) => console.error('Error loading top viewed products:', error)
    });

    this._product.getTopBuyClickedProducts().subscribe({
      next: (products: any) => this.TopBuyClickedProducts = products || [],
      error: (error) => console.error('Error loading top buy clicked products:', error)
    });

    this._product.getTopCartAddedProducts().subscribe({
      next: (products: any) => this.TopCartAddedProducts = products || [],
      error: (error) => console.error('Error loading top cart added products:', error)
    });
  }

  private loadMonthlyData(): void {
    this._product.getMonthlyPerformance(6).subscribe({
      next: (data: any) => this.monthlyData = data || [],
      error: (error) => console.error('Error loading monthly data:', error)
    });
  }

  // ========== CHART METHODS ==========

  private loadCharts(): void {
    this.loadViewsChart();
    this.loadBuyClicksChart();
    this.loadConversionChart();
  }

  private loadViewsChart(): void {
    this._product.getViewsOverTime(this.selectedDays).subscribe({
      next: (data: any) => {
        if (!data || data.length === 0) return;
        this.createLineChart('viewsChart', this.viewsChart, data, 'Views', 'rgb(54, 162, 235)');
      },
      error: (error) => console.error('Error loading views chart:', error)
    });
  }

  private loadBuyClicksChart(): void {
    this._product.getBuyClicksOverTime(this.selectedDays).subscribe({
      next: (data: any) => {
        if (!data || data.length === 0) return;
        this.createLineChart('buyClicksChart', this.buyClicksChart, data, 'Buy Clicks', 'rgb(75, 192, 192)');
      },
      error: (error) => console.error('Error loading buy clicks chart:', error)
    });
  }

  private loadConversionChart(): void {
    this._product.getConversionOverTime(this.selectedDays).subscribe({
      next: (data: any) => {
        if (!data || data.length === 0) return;
        
        const canvas = document.getElementById('conversionChart') as HTMLCanvasElement;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        if (this.conversionChart) {
          this.conversionChart.destroy();
        }

        this.conversionChart = new Chart(ctx, {
          type: 'line',
          data: {
            labels: data.map((d: any) => d.date),
            datasets: [{
              label: 'Conversion Rate (%)',
              data: data.map((d: any) => d.conversionRate),
              borderColor: 'rgb(153, 102, 255)',
              backgroundColor: 'rgba(153, 102, 255, 0.1)',
              tension: 0.4,
              fill: true,
            }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
            },
            scales: {
              y: {
                beginAtZero: true,
                ticks: {
                  callback: (value) => value + '%',
                },
              },
            },
          },
        });
      },
      error: (error) => console.error('Error loading conversion chart:', error)
    });
  }

  private createLineChart(
    canvasId: string, 
    chart: Chart | null, 
    data: any[], 
    label: string, 
    color: string
  ): void {
    const canvas = document.getElementById(canvasId) as HTMLCanvasElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (chart) {
      chart.destroy();
    }

    const newChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: data.map((d: any) => d.date),
        datasets: [{
          label: label,
          data: data.map((d: any) => d.count),
          borderColor: color,
          backgroundColor: color.replace('rgb', 'rgba').replace(')', ', 0.1)'),
          tension: 0.4,
          fill: true,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
        },
        scales: {
          y: { beginAtZero: true },
        },
      },
    });

    if (canvasId === 'viewsChart') this.viewsChart = newChart;
    else if (canvasId === 'buyClicksChart') this.buyClicksChart = newChart;
  }

  onDaysChange(days: number): void {
    this.selectedDays = days;
    this.loadCharts();
  }

  // ========== LOCATION ANALYTICS ==========

  private loadLocationAnalytics(): void {
    this.loadCountryData();
    this.loadCityData();
  }

  private loadCountryData(): void {
    
    if (this.viewsByCountry.length > 0) {
      this.loadWorldMap();
    }

    // Uncomment when API is ready:
    this._product.getViewsByCountry().subscribe({
      next: (data: any) => {
        this.viewsByCountry = data || [];
        if (this.viewsByCountry.length > 0) {
          this.loadWorldMap();
        }
      },
      error: (error) => console.error('Error loading country data:', error)
    });
  }

  private loadCityData(): void {

    // Uncomment when API is ready:
    this._product.getViewsByCity().subscribe({
      next: (data: any) => this.viewsByCity = data || [],
      error: (error) => console.error('Error loading city data:', error)
    });
  }

  private async loadWorldMap(): Promise<void> {
    if (!this.viewsByCountry || this.viewsByCountry.length === 0) {
      return;
    }

    try {
      const response = await fetch('https://unpkg.com/world-atlas@2/countries-50m.json');
      const worldData = await response.json();
      const countries = (window as any).topojson.feature(worldData, worldData.objects.countries);

      const canvas = document.getElementById('worldMapChart') as HTMLCanvasElement;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (this.worldMapChart) {
        this.worldMapChart.destroy();
      }

      const countryViewMap: { [key: string]: number } = {};
      this.viewsByCountry.forEach((item) => {
        countryViewMap[item.country] = item.views;
      });

      const chartData = countries.features.map((feature: any) => {
        const countryName = feature.properties.name;
        const views = countryViewMap[countryName] || 0;
        return {
          feature: feature,
          value: views,
          countryName: countryName,
        };
      });

      const maxViews = Math.max(...this.viewsByCountry.map((c) => c.views));

      this.worldMapChart = new Chart(ctx, {
        type: 'choropleth',
        data: {
          labels: countries.features.map((d: any) => d.properties.name),
          datasets: [{
            label: 'Views by Country',
            data: chartData,
            backgroundColor: (context: any) => {
              if (context.dataIndex == null) return 'rgba(200, 200, 200, 0.3)';
              const value = context.dataset.data[context.dataIndex].value;
              if (value === 0) return 'rgba(200, 200, 200, 0.3)';
              const intensity = value / maxViews;
              return `rgba(54, 162, 235, ${0.2 + intensity * 0.7})`;
            },
            borderColor: 'rgba(0, 0, 0, 0.2)',
            borderWidth: 0.5,
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                title: (context: any) => context[0].raw.countryName || 'Unknown',
                label: (context: any) => `Views: ${context.raw.value.toLocaleString()}`,
              },
            },
          },
          scales: {
            projection: {
              axis: 'x',
              projection: 'equalEarth',
            },
          },
        },
      } as any);
    } catch (error) {
      console.error('Error loading world map:', error);
    }
  }

  // ========== MOROCCO MAP ==========

  private loadMoroccoAnalytics(): void {
    
    if (this.moroccoDetails.length > 0) {
      this.initializeMoroccoMap();
    }

    // Uncomment when API is ready:
    this._product.getMoroccoDetails().subscribe({
      next: (data: any) => {
        this.moroccoDetails = data || [];
        if (this.moroccoDetails.length > 0) {
          this.initializeMoroccoMap();
        }
      },
      error: (error) => console.error('Error loading Morocco data:', error)
    });
  }


  private initializeMoroccoMap(): void {
    setTimeout(() => {
      const container = document.getElementById('moroccoMapContainer');
      if (!container) {
        console.error('Map container not found');
        return;
      }

      this.destroyMap();

      this.vectorSource = new VectorSource();
      this.vectorLayer = new VectorLayer({ source: this.vectorSource });

      this.moroccoMap = new Map({
        target: 'moroccoMapContainer',
        layers: [
          new TileLayer({ source: new OSM() }),
          this.vectorLayer,
        ],
        view: new View({
          center: fromLonLat([-7.09, 31.79]),
          zoom: 6,
          minZoom: 5,
          maxZoom: 18,
        }),
      });

      this.addMarkersToMap();
      this.setupPopupInteraction();
    }, 200);
  }

  private addMarkersToMap(): void {
    if (!this.moroccoMap || !this.vectorSource || !this.moroccoDetails.length) {
      return;
    }

    const maxViews = Math.max(...this.moroccoDetails.map((d) => d.views || 0));

    this.moroccoDetails.forEach((location) => {
      if (!location.latitude || !location.longitude) return;

      const radius = Math.max(8, Math.min(25, (location.views / maxViews) * 25));

      const marker = new Feature({
        geometry: new Point(fromLonLat([location.longitude, location.latitude])),
        city: location.city || 'Unknown',
        quartier: location.quartier || 'Centre',
        views: location.views || 0,
      });

      marker.setStyle(
        new Style({
          image: new CircleStyle({
            radius: radius,
            fill: new Fill({ color: 'rgba(231, 76, 60, 0.8)' }),
            stroke: new Stroke({ color: '#fff', width: 2 }),
          }),
        })
      );

      this.vectorSource!.addFeature(marker);
    });
  }

  private setupPopupInteraction(): void {
    if (!this.moroccoMap) return;

    const popupContainer = this.createPopupElement();
    const popupContent = popupContainer.querySelector('.ol-popup-content') as HTMLElement;
    const popupCloser = popupContainer.querySelector('button') as HTMLElement;

    this.popupOverlay = new Overlay({
      element: popupContainer,
      autoPan: { animation: { duration: 250 } },
    });

    this.moroccoMap.addOverlay(this.popupOverlay);

    popupCloser.onclick = () => {
      this.popupOverlay!.setPosition(undefined);
      popupCloser.blur();
    };

    this.moroccoMap.on('click', (evt) => {
      const feature = this.moroccoMap!.forEachFeatureAtPixel(
        evt.pixel,
        (feature) => feature
      );

      if (feature) {
        const city = feature.get('city');
        const quartier = feature.get('quartier');
        const views = feature.get('views');

        popupContent.innerHTML = `
          <div style="display: flex; align-items: center; margin-bottom: 8px;">
            <span style="font-size: 24px; margin-right: 8px;">📍</span>
            <strong style="font-size: 16px; color: #2c3e50;">${city}</strong>
          </div>
          <div style="color: #7f8c8d; font-size: 14px; margin-bottom: 8px; padding-left: 32px;">
            ${quartier}
          </div>
          <div style="display: flex; align-items: center; padding-left: 32px;">
            <span style="font-size: 18px; margin-right: 6px;">📊</span>
            <span style="color: #e74c3c; font-weight: bold; font-size: 15px;">
              ${views} views
            </span>
          </div>
        `;

        this.popupOverlay!.setPosition(evt.coordinate);
      } else {
        this.popupOverlay!.setPosition(undefined);
      }
    });

    this.moroccoMap.on('pointermove', (evt) => {
      const pixel = this.moroccoMap!.getEventPixel(evt.originalEvent);
      const hit = this.moroccoMap!.hasFeatureAtPixel(pixel);
      this.moroccoMap!.getTargetElement().style.cursor = hit ? 'pointer' : '';
    });
  }

  private createPopupElement(): HTMLElement {
    const container = document.createElement('div');
    container.className = 'ol-popup';
    container.style.cssText = `
      position: absolute;
      background-color: white;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      padding: 15px;
      border-radius: 8px;
      bottom: 12px;
      left: -50px;
      min-width: 200px;
      font-family: Arial, sans-serif;
    `;

    const closer = document.createElement('button');
    closer.textContent = '×';
    closer.style.cssText = `
      position: absolute;
      top: 5px;
      right: 8px;
      border: none;
      background: none;
      font-size: 24px;
      cursor: pointer;
      color: #999;
    `;

    const content = document.createElement('div');
    content.className = 'ol-popup-content';

    container.appendChild(closer);
    container.appendChild(content);
    document.body.appendChild(container);

    return container;
  }

  // ========== CLEANUP ==========

  private destroyCharts(): void {
    if (this.viewsChart) {
      this.viewsChart.destroy();
      this.viewsChart = null;
    }
    if (this.buyClicksChart) {
      this.buyClicksChart.destroy();
      this.buyClicksChart = null;
    }
    if (this.conversionChart) {
      this.conversionChart.destroy();
      this.conversionChart = null;
    }
    if (this.worldMapChart) {
      this.worldMapChart.destroy();
      this.worldMapChart = null;
    }
  }

  private destroyMap(): void {
    if (this.moroccoMap) {
      this.moroccoMap.setTarget(undefined);
      this.moroccoMap = null;
    }
    if (this.vectorSource) {
      this.vectorSource.clear();
      this.vectorSource = null;
    }
    this.vectorLayer = null;
    this.popupOverlay = null;
  }
}