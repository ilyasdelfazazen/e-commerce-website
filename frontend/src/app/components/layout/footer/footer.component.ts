import { Component, OnInit, OnDestroy, AfterViewInit } from '@angular/core';
import { GeneralService } from '../../../core/services/general/general.service';
import Map from 'ol/Map';
import View from 'ol/View';
import TileLayer from 'ol/layer/Tile';
import OSM from 'ol/source/OSM';
import { fromLonLat } from 'ol/proj';
import Feature from 'ol/Feature';
import Point from 'ol/geom/Point';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import { Icon, Style } from 'ol/style';

@Component({
  selector: 'app-footer',
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.scss',
})
export class FooterComponent implements OnInit, AfterViewInit, OnDestroy {
  website: any = {};
  storeMap: Map | null = null;

  constructor(private _general: GeneralService) {}

  ngOnInit(): void {
    this._general.getGeneral().subscribe({
      next: (res) => {
        this.website = res;
        // console.log('Website data loaded:', this.website);
      },
      // error: (err) =>  console.log(err),
    });
  }

  ngAfterViewInit(): void {
    // Wait a bit to ensure website data is loaded
    setTimeout(() => {
      if (this.website) {
        this.initStoreMap();
      }
    }, 500);
  }

  ngOnDestroy(): void {
    // Clean up map
    if (this.storeMap) {
      this.storeMap.setTarget(undefined);
      this.storeMap = null;
    }
  }

  initStoreMap() {
    const container = document.getElementById('storeMapContainer');
    if (!container) {
      console.error('Store map container not found');
      return;
    }

    // Get coordinates from website data or use defaults
    const latitude = this.website?.store_latitude || 33.5731;
    const longitude = this.website?.store_longitude || -7.5898;

    // console.log('Initializing store map at:', latitude, longitude);

    try {
      // Create marker feature
      const markerFeature = new Feature({
        geometry: new Point(fromLonLat([longitude, latitude])),
      });

      // Style the marker with a pin icon
      markerFeature.setStyle(
        new Style({
          image: new Icon({
            anchor: [0.5, 1],
            src: 'https://cdn.mapmarker.io/api/v1/pin?size=50&hoffset=1&icon=fa-store&color=DC3545&background=FFF',
            scale: 1,
          }),
        })
      );

      // Create vector source and layer
      const vectorSource = new VectorSource({
        features: [markerFeature],
      });

      const vectorLayer = new VectorLayer({
        source: vectorSource,
      });

      // Create the map
      this.storeMap = new Map({
        target: 'storeMapContainer',
        layers: [
          new TileLayer({
            source: new OSM(),
          }),
          vectorLayer,
        ],
        view: new View({
          center: fromLonLat([longitude, latitude]),
          zoom: 15,
        }),
        controls: [], // NEW: This removes ALL controls including attribution
      });

      // console.log('✅ Store map initialized successfully');
    } catch (error) {
      console.error('❌ Error initializing store map:', error);
    }
  }
  getCurrentYear(): number {
    return new Date().getFullYear();
  }
}
