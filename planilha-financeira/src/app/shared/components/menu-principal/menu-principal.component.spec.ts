import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MenuPrincipalComponent } from './menu-principal.component';

describe('Menu principal das ferramentas', () => {
  it('exibe o botão Home e os dois atalhos das ferramentas', async () => {
    await TestBed.configureTestingModule({
      imports: [MenuPrincipalComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(MenuPrincipalComponent);
    fixture.detectChanges();

    const home = fixture.nativeElement.querySelector('.botao-home') as HTMLAnchorElement;
    const links = Array.from(
      fixture.nativeElement.querySelectorAll('nav a') as NodeListOf<HTMLAnchorElement>,
      (link) => ({ href: link.getAttribute('href'), texto: link.textContent?.trim() }),
    );

    expect(home.getAttribute('href')).toBe('/');
    expect(home.textContent?.trim()).toBe('Home');
    expect(links).toEqual([
      { href: '/', texto: 'Planilha' },
      { href: '/cartoes', texto: 'Cartões' },
    ]);
  });

  it('permite ocultar e reabrir o menu', async () => {
    await TestBed.configureTestingModule({
      imports: [MenuPrincipalComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(MenuPrincipalComponent);
    fixture.detectChanges();

    const menu = fixture.nativeElement.querySelector('#menu-ferramentas') as HTMLElement;
    expect(menu.hidden).toBeFalse();

    const ocultar = fixture.nativeElement.querySelector(
      '.menu-cabecalho .botao-alternar-menu',
    ) as HTMLButtonElement;
    ocultar.click();
    fixture.detectChanges();

    expect(menu.hidden).toBeTrue();
    expect(getComputedStyle(menu).display).toBe('none');
    expect(
      (fixture.nativeElement.querySelector('.botao-menu-flutuante') as HTMLButtonElement)
        .getAttribute('aria-expanded'),
    ).toBe('false');

    (fixture.nativeElement.querySelector('.botao-menu-flutuante') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(menu.hidden).toBeFalse();
  });
});
