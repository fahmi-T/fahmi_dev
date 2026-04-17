// import { isPlatformBrowser, NgClass, NgIf } from '@angular/common';
// import { MatMenuModule } from '@angular/material/menu';
// import {
//     Component,
//     HostListener,
//     Inject,
//     PLATFORM_ID,
//     ViewChild,
// } from '@angular/core';
// import { ToggleService } from '../sidebar/toggle.service';
// import { MatButtonModule } from '@angular/material/button';
// import { Router, RouterLink } from '@angular/router';
// import { CustomizerSettingsService } from '../../customizer-settings/customizer-settings.service';
// import { UsersService } from '../../services/users.service';
// import { MatFormFieldModule } from '@angular/material/form-field';
// import {
//     MatSlideToggleChange,
//     MatSlideToggleModule,
// } from '@angular/material/slide-toggle';
// // import { SocketService } from '../../services/socket.service';

// import { AuthService } from '../../services/auth.service';

// @Component({
//     selector: 'app-header',
//     imports: [
//         NgClass,
//         MatMenuModule,
//         MatButtonModule,
//         RouterLink,
//         NgIf,
//         MatFormFieldModule,
//         MatSlideToggleModule,
//     ],
//     templateUrl: './header.component.html',
//     styleUrl: './header.component.scss',
// })
// export class HeaderComponent {
//     // isSidebarToggled
//     isSidebarToggled = false;
//     users: any;
//     user_type: any;

//     // isToggled
//     isToggled = false;

//     constructor(
//         private toggleService: ToggleService,
//         public themeService: CustomizerSettingsService,
//         private usersService: UsersService,
//         private router: Router,
//         @Inject(PLATFORM_ID) private platformId: Object,
//         private authService: AuthService
//     ) {
//         console.log('🟢 Header constructor');

//         this.toggleService.isSidebarToggled$.subscribe((isSidebarToggled) => {
//             this.isSidebarToggled = isSidebarToggled;
//         });
//         this.themeService.isToggled$.subscribe((isToggled) => {
//             this.isToggled = isToggled;
//         });
//     }

//     ngOnInit(): void {
//         console.log('************Header loaded*************');
//         if (isPlatformBrowser(this.platformId)) {
//             this.user_type = localStorage.getItem('user_type');
//         }
//         this.getProfile(); // call once on app load

//         this.authService.loginSuccess$.subscribe(() => {
//             console.log('🔔🔔🔔🔔🔔🔔 Login detected in header  🔔🔔🔔🔔🔔');
//             this.getProfile(); // call your important API
//         });
//     }

//     ngAfterViewInit(): void {
//         console.log('🟢 Header ngAfterViewInit');
//     }

//     // Burger Menu Toggle
//     toggle() {
//         this.toggleService.toggle();
//     }

//     // Header Sticky
//     isSticky: boolean = false;
//     @HostListener('window:scroll', ['$event'])
//     checkScroll() {
//         const scrollPosition =
//             window.scrollY ||
//             document.documentElement.scrollTop ||
//             document.body.scrollTop ||
//             0;
//         if (scrollPosition >= 50) {
//             this.isSticky = true;
//         } else {
//             this.isSticky = false;
//         }
//     }

//     // Dark Mode
//     toggleTheme() {
//         this.themeService.toggleTheme();
//     }

//     private getProfile(): void {
//         this.usersService.getProfile().subscribe({
//             next: (response) => {
//                 if (response && response.success) {
//                     this.users = response.data || [];
//                 } else {
//                     // this.toastr.error('Failed to load users', 'Failed');
//                     console.error('Failed to load profile:', response?.message);
//                 }
//             },
//             error: (error) => {
//                 console.error('API error:', error);
//             },
//         });
//     }

//     onLogout() {
//         // 🟢 Example: Clear local storage/session
//         localStorage.removeItem('token');
//         localStorage.removeItem('user_type');

//         localStorage.removeItem('super_admin');

//         sessionStorage.clear();

//         // 🟢 (Optional) Call API to invalidate session
//         // this.authService.logout().subscribe(() => {
//         //   this.router.navigate(['/authentication/logout']);
//         // });

//         // 🟢 Redirect after logout
//         this.router.navigate(['/authentication/logout']);
//     }
// }

import { CommonModule, isPlatformBrowser, NgClass, NgFor, NgIf } from '@angular/common';
import { MatMenuModule } from '@angular/material/menu';
import {
    Component,
    HostListener,
    Inject,
    PLATFORM_ID,
    ViewChild,
} from '@angular/core';
import { ToggleService } from '../sidebar/toggle.service';
import { MatButtonModule } from '@angular/material/button';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { CustomizerSettingsService } from '../../customizer-settings/customizer-settings.service';
import { UsersService } from '../../services/users.service';
import { MatFormFieldModule } from '@angular/material/form-field';
import {
    MatSlideToggleChange,
    MatSlideToggleModule,
} from '@angular/material/slide-toggle';
// import { SocketService } from '../../services/socket.service';

import { AuthService } from '../../services/auth.service';
import { MatSelectModule } from '@angular/material/select';
import { CoreService } from '../../services/core.service';
import { filter } from 'rxjs';
import { NotificationService } from '../../services/notification.service';

@Component({
    selector: 'app-header',
    imports: [
        NgClass,
        MatMenuModule,
        MatButtonModule,
        RouterLink,
        NgIf,
        NgFor,
        CommonModule,
        MatFormFieldModule,
        MatSlideToggleModule,
        MatSelectModule,
    ],
    templateUrl: './header.component.html',
    styleUrl: './header.component.scss',
})
export class HeaderComponent {
    // isSidebarToggled
    isSidebarToggled = false;
    users: any;
    user_type: any;

    // isToggled
    isToggled = false;

    // Month Dropdown
    showMonthDropdown: boolean = false;
    months: { label: string; value: string }[] = [];
    selectedMonth: string = '';
    notifications: NotificationItem[] = [];
    activeNotificationTab: 'unread' | 'viewed' = 'unread';
    unreadNotificationCount = 0;
    isNotificationsLoading = false;
    private routerSubscription: any;
    private readonly isBrowser: boolean;

    constructor(
        private toggleService: ToggleService,
        public themeService: CustomizerSettingsService,
        private usersService: UsersService,
        private router: Router,
        @Inject(PLATFORM_ID) private platformId: Object,
        private authService: AuthService,
        private coreService: CoreService,
        private notificationService: NotificationService
    ) {
        this.isBrowser = isPlatformBrowser(this.platformId);
        console.log('🟢 Header constructor');

        this.toggleService.isSidebarToggled$.subscribe((isSidebarToggled) => {
            this.isSidebarToggled = isSidebarToggled;
        });
        this.themeService.isToggled$.subscribe((isToggled) => {
            this.isToggled = isToggled;
        });
    }

    ngOnInit(): void {
        console.log('************Header loaded*************');
        if (this.isBrowser) {
            this.user_type = localStorage.getItem('user_type');
            this.getProfile();
            this.loadNotifications();
        }

        this.authService.loginSuccess$.subscribe(() => {
            console.log('🔔🔔🔔🔔🔔🔔 Login detected in header  🔔🔔🔔🔔🔔');
            this.getProfile(); // call your important API
            this.loadNotifications();
        });

        // Check for /crm route and initialize month dropdown
        this.checkIfOnCrmRoute(this.router.url);

    // Listen to ALL future route changes
    this.routerSubscription = this.router.events
        .pipe(filter(event => event instanceof NavigationEnd))
        .subscribe((event: NavigationEnd) => {
            this.checkIfOnCrmRoute(event.urlAfterRedirects);
        });
    }

    private checkIfOnCrmRoute(url: string): void {
    if (url === '/crm' || url.startsWith('/crm?') || url.startsWith('/crm#')) {
        if (!this.showMonthDropdown) {
            this.showMonthDropdown = true;
            this.generateMonths();
        }
        if (!this.selectedMonth) {
            this.selectedMonth = this.coreService.getCurrentMonth();
        }
        this.coreService.setSelectedMonth(this.selectedMonth);
    } else {
        this.showMonthDropdown = false;
    }
}



    ngAfterViewInit(): void {
        console.log('🟢 Header ngAfterViewInit');
    }

    // Burger Menu Toggle
    toggle() {
        this.toggleService.toggle();
    }

    // Header Sticky
    isSticky: boolean = false;
   @HostListener('window:scroll', ['$event'])
    checkScroll(event: Event) {
    const scrollPosition =
        window.scrollY ||
        document.documentElement.scrollTop ||
        document.body.scrollTop ||
        0;

    this.isSticky = scrollPosition >= 50;
    }


    // Dark Mode
    toggleTheme() {
        this.themeService.toggleTheme();
    }

    loadNotifications(tab: 'unread' | 'viewed' = this.activeNotificationTab): void {
        if (!this.isBrowser || !localStorage.getItem('token')) {
            return;
        }

        this.activeNotificationTab = tab;
        this.isNotificationsLoading = true;
        this.notificationService.getNotifications(1, tab === 'viewed').subscribe({
            next: (response) => {
                if (response?.success) {
                    this.notifications = response.data?.notifications || [];
                    if (tab === 'unread') {
                        this.unreadNotificationCount =
                            response.data?.unreadCount ??
                            this.notifications.filter(
                                (notification) => !notification.is_viewed,
                            ).length;
                    }
                } else {
                    console.error(
                        'Failed to load notifications:',
                        response?.message,
                    );
                }
                this.isNotificationsLoading = false;
            },
            error: (error) => {
                console.error('Notification API error:', error);
                this.isNotificationsLoading = false;
            },
        });
    }

    loadUnreadNotificationCount(): void {
        if (!this.isBrowser || !localStorage.getItem('token')) {
            return;
        }

        this.notificationService.getNotifications(1, false).subscribe({
            next: (response) => {
                if (response?.success) {
                    const unreadNotifications =
                        response.data?.notifications || [];
                    this.unreadNotificationCount =
                        response.data?.unreadCount ??
                        unreadNotifications.length;
                }
            },
            error: (error) => {
                console.error('Unread notification count error:', error);
            },
        });
    }

    viewNotification(notification: NotificationItem): void {
        const taskId = notification?.task?.id;

        this.notificationService.markViewed(notification.id).subscribe({
            next: (response) => {
                if (response?.success) {
                    this.loadNotifications();
                    this.loadUnreadNotificationCount();
                }

                if (taskId) {
                    this.router.navigate(['/task/create-task'], {
                        queryParams: { task_id: taskId },
                    });
                }
            },
            error: (error) => {
                console.error('Mark notification viewed error:', error);

                if (taskId) {
                    this.router.navigate(['/task/create-task'], {
                        queryParams: { task_id: taskId },
                    });
                }
            },
        });
    }

    private getProfile(): void {
        if (!this.isBrowser || !localStorage.getItem('token')) {
            return;
        }

        this.usersService.getProfile().subscribe({
            next: (response) => {
                if (response && response.success) {
                    this.users = response.data || [];
                } else {
                    console.error('Failed to load profile:', response?.message);
                }
            },
            error: (error) => {
                console.error('API error:', error);
            },
        });
    }

    onLogout() {
        localStorage.removeItem('token');
        localStorage.removeItem('user_type');

        localStorage.removeItem('super_admin');

        sessionStorage.clear();
        this.notifications = [];
        this.unreadNotificationCount = 0;

        this.router.navigate(['/authentication/logout']);
    }

    private generateMonths(): void {
        const now = new Date(); // Use current date; adjust to January 05, 2026 if needed: new Date(2026, 0, 5)
        this.selectedMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

        for (let i = 0; i < 12; i++) { // Last 12 months including current
            const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const label = date.toLocaleString('default', { month: 'long' }) + ' ' + date.getFullYear();
            const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            this.months.push({ label, value });
        }
    }

    onMonthChange(value: string): void {
        this.coreService.setSelectedMonth(value);
    }
}

interface NotificationItem {
    id: any;
    type: string;
    title: string;
    message: string;
    is_viewed: boolean;
    createdAt: string;
    updatedAt: string;
    task?: {
        id: any;
        task_title?: string;
        priority?: string;
        status?: string;
        due_date?: string;
    };
    recipient?: any;
}
