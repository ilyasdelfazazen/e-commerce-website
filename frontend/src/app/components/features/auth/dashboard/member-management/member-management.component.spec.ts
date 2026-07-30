import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MemeberManagementComponent } from './member-management.component';

describe('MemeberManagementComponent', () => {
  let component: MemeberManagementComponent;
  let fixture: ComponentFixture<MemeberManagementComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [MemeberManagementComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(MemeberManagementComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
