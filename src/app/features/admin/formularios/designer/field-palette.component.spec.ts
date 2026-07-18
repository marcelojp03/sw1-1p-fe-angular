import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { FieldPaletteComponent } from './field-palette.component';

describe('FieldPaletteComponent', () => {
  let fixture: ComponentFixture<FieldPaletteComponent>;
  let component: FieldPaletteComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [FieldPaletteComponent] }).compileComponents();
    fixture = TestBed.createComponent(FieldPaletteComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('emits TEXT', () => {
    spyOn(component.add, 'emit');
    const btn = fixture.debugElement.queryAll(By.css('button'))[0];
    btn.nativeElement.click();
    expect(component.add.emit).toHaveBeenCalledWith('TEXT');
  });

  it('emits TEXTAREA', () => {
    spyOn(component.add, 'emit');
    const btn = fixture.debugElement.queryAll(By.css('button'))[1];
    btn.nativeElement.click();
    expect(component.add.emit).toHaveBeenCalledWith('TEXTAREA');
  });

  it('emits NUMBER', () => {
    spyOn(component.add, 'emit');
    const btn = fixture.debugElement.queryAll(By.css('button'))[2];
    btn.nativeElement.click();
    expect(component.add.emit).toHaveBeenCalledWith('NUMBER');
  });

  it('emits DATE', () => {
    spyOn(component.add, 'emit');
    const btn = fixture.debugElement.queryAll(By.css('button'))[3];
    btn.nativeElement.click();
    expect(component.add.emit).toHaveBeenCalledWith('DATE');
  });

  it('emits DATETIME', () => {
    spyOn(component.add, 'emit');
    const btn = fixture.debugElement.queryAll(By.css('button'))[4];
    btn.nativeElement.click();
    expect(component.add.emit).toHaveBeenCalledWith('DATETIME');
  });

  it('disabled prevents clicks', () => {
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();
    const btns = fixture.debugElement.queryAll(By.css('button'));
    expect(btns.every(b => b.nativeElement.disabled)).toBeTrue();
  });
});
