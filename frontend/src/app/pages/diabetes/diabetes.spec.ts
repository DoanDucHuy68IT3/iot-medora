import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Diabetes } from './diabetes';

describe('Diabetes', () => {
  let component: Diabetes;
  let fixture: ComponentFixture<Diabetes>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Diabetes],
    }).compileComponents();

    fixture = TestBed.createComponent(Diabetes);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
