import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, HostBinding, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ThemeService } from '../../services/theme.service';

@Component({
  selector: 'app-menu-principal',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './menu-principal.component.html',
  styleUrl: './menu-principal.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuPrincipalComponent {
  readonly theme = inject(ThemeService);
  private readonly mobileViewport =
    inject(DOCUMENT).defaultView?.matchMedia('(max-width: 768px)') ?? null;
  menuAberto = !this.mobileViewport?.matches;

  @HostBinding('class.menu-fechado')
  get menuFechado(): boolean {
    return !this.menuAberto;
  }

  alternarMenu(): void {
    this.menuAberto = !this.menuAberto;
  }
}
