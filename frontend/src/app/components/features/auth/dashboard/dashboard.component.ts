import { Component } from '@angular/core';
import { AuthService } from '../../../../core/services/auth/auth.service';
@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent {
  constructor(
    public auth: AuthService  
  ){}
  // In your admin component
// this._product.getProductStatistics(productId).subscribe(data => {
//   // console.log('Views:', data.statistics.view);
//   // console.log('Buy Clicks:', data.statistics.buy_clicks);
//   // console.log('Cart Additions:', data.statistics.cart_additions);
  
//   // Calculate conversion rate
//   const conversionRate = (data.statistics.buy_clicks / data.statistics.view * 100).toFixed(2);
// });

}
