import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
    providedIn: 'root',
})
export class NotificationService {
    private apiUrl = environment.apiBaseUrl;

    constructor(private http: HttpClient) {}

    getNotifications(page: number, isViewed?: boolean): Observable<any> {
        let params = new HttpParams();

        if (isViewed !== undefined) {
            params = params.set('is_viewed', String(isViewed));
        }

        return this.http.get<any>(
            `${this.apiUrl}/admin/notification/list/${page}`,
            { params },
        );
    }

    markViewed(notificationId: any): Observable<any> {
        return this.http.patch<any>(
            `${this.apiUrl}/admin/notification/viewed/${notificationId}`,
            {},
        );
    }
}
