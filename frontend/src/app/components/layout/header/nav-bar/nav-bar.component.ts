import { Component } from '@angular/core';
import { CategoryService } from '../../../../core/services/category/category.service';

@Component({
  selector: 'app-nav-bar',
  templateUrl: './nav-bar.component.html',
  styleUrl: './nav-bar.component.scss'
})
export class NavBarComponent {
  // No need for navigation logic in TypeScript anymore
  // RouterLink in HTML handles navigation
  activatedCategories : any = {};
  constructor(
    private categoryService: CategoryService
  ){
  }
  ngOnInit():void{
    this.categoryService.getActivatedCategories()
      .subscribe({
        next: res=> this.activatedCategories = res,
        // error : err=>  console.log(err)
      })
  }
}