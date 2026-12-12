import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MenuPrincipalComponent } from './menu-principal.component';

function mockMobileViewport(matches: boolean): void {
  const matchMedia = window.matchMedia.bind(window);
  const mobileViewport = matchMedia('(max-width: 768px)');
  spyOnProperty(mobileViewport, 'matches', 'get').and.returnValue(matches);
  spyOn(window, 'matchMedia').and.callFake((query) =>
    query === '(max-width: 768px)' ? mobileViewport : matchMedia(query),
  );
}

describe('Menu principal das ferramentas', () => {
  afterEach(() => {
    localStorage.removeItem('planilha-financeira:theme');
  });

  it('exibe o botão Home e os atalhos das ferramentas', async () => {
    mockMobileViewport(false);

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
      { href: '/emprestimos', texto: 'Empréstimos' },
      { href: '/simulador-emprestimos', texto: 'Simulador de empréstimos' },
      { href: '/saude-financeira', texto: 'Saúde financeira' },
    ]);
  });

  it('inicia com o menu oculto em telas mobile', async () => {
    mockMobileViewport(true);

    await TestBed.configureTestingModule({
      imports: [MenuPrincipalComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(MenuPrincipalComponent);
    fixture.detectChanges();

    expect(
      (fixture.nativeElement.querySelector('#menu-ferramentas') as HTMLElement).hidden,
    ).toBeTrue();
    expect(
      (fixture.nativeElement.querySelector('.botao-menu-flutuante') as HTMLButtonElement).hidden,
    ).toBeFalse();
  });

  it('permite ocultar e reabrir o menu', async () => {
    mockMobileViewport(false);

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

  it('permite escolher e persiste uma das três opções de tema', async () => {
    mockMobileViewport(false);

    await TestBed.configureTestingModule({
      imports: [MenuPrincipalComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(MenuPrincipalComponent);
    fixture.detectChanges();

    const botoes = Array.from(
      fixture.nativeElement.querySelectorAll('.botao-tema') as NodeListOf<HTMLButtonElement>,
    );
    expect(botoes.map((botao) => botao.textContent?.trim())).toEqual([
      'Claro',
      'Escuro',
      'Sistema',
    ]);
    expect(botoes[0].getAttribute('aria-pressed')).toBe('true');

    botoes[1].click();
    fixture.detectChanges();
    expect(botoes[1].getAttribute('aria-pressed')).toBe('true');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem('planilha-financeira:theme')).toBe('dark');

    botoes[2].click();
    fixture.detectChanges();
    expect(botoes[2].getAttribute('aria-pressed')).toBe('true');
    expect(localStorage.getItem('planilha-financeira:theme')).toBe('system');
    expect(document.documentElement.getAttribute('data-theme')).toBe(
      window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
    );
  });
});
