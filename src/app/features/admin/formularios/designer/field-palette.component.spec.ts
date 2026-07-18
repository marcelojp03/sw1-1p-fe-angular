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
    fixture.debugElement.queryAll(By.css('button'))[0].nativeElement.click();
    expect(component.add.emit).toHaveBeenCalledWith('TEXT');
  });

  it('emits TEXTAREA', () => {
    spyOn(component.add, 'emit');
    fixture.debugElement.queryAll(By.css('button'))[1].nativeElement.click();
    expect(component.add.emit).toHaveBeenCalledWith('TEXTAREA');
  });

  it('emits NUMBER', () => {
    spyOn(component.add, 'emit');
    fixture.debugElement.queryAll(By.css('button'))[2].nativeElement.click();
    expect(component.add.emit).toHaveBeenCalledWith('NUMBER');
  });

  it('emits DATE', () => {
    spyOn(component.add, 'emit');
    fixture.debugElement.queryAll(By.css('button'))[3].nativeElement.click();
    expect(component.add.emit).toHaveBeenCalledWith('DATE');
  });

  it('emits DATETIME', () => {
    spyOn(component.add, 'emit');
    fixture.debugElement.queryAll(By.css('button'))[4].nativeElement.click();
    expect(component.add.emit).toHaveBeenCalledWith('DATETIME');
  });

  it('emits SELECT', () => {
    spyOn(component.add, 'emit');
    fixture.debugElement.queryAll(By.css('button'))[5].nativeElement.click();
    expect(component.add.emit).toHaveBeenCalledWith('SELECT');
  });

  it('emits RADIO', () => {
    spyOn(component.add, 'emit');
    fixture.debugElement.queryAll(By.css('button'))[6].nativeElement.click();
    expect(component.add.emit).toHaveBeenCalledWith('RADIO');
  });

  it('emits CHECKBOX', () => {
    spyOn(component.add, 'emit');
    fixture.debugElement.queryAll(By.css('button'))[7].nativeElement.click();
    expect(component.add.emit).toHaveBeenCalledWith('CHECKBOX');
  });

  it('emits CHECKLIST', () => {
    spyOn(component.add, 'emit');
    fixture.debugElement.queryAll(By.css('button'))[8].nativeElement.click();
    expect(component.add.emit).toHaveBeenCalledWith('CHECKLIST');
  });

  it('emits GRID', () => {
    spyOn(component.add, 'emit');
    fixture.debugElement.queryAll(By.css('button'))[9].nativeElement.click();
    expect(component.add.emit).toHaveBeenCalledWith('GRID');
  });

  it('does not emit when disabled', () => {
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();
    spyOn(component.add, 'emit');
    fixture.debugElement.queryAll(By.css('button'))[0].nativeElement.click();
    expect(component.add.emit).not.toHaveBeenCalled();
  });
});
