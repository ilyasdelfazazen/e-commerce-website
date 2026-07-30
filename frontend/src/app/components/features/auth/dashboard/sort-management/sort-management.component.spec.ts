import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SortManagementComponent } from './sort-management.component';

describe('SortManagementComponent', () => {
  let component: SortManagementComponent;
  let fixture: ComponentFixture<SortManagementComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [SortManagementComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(SortManagementComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
