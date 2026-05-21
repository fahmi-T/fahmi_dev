import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
    providedIn: 'root',
})
export class IncentiveService {
    private apiUrl = environment.apiBaseUrl;

    constructor(private http: HttpClient) {}

    createIncentive(payload: any): Observable<any> {
        return this.http.post<any>(
            `${this.apiUrl}/admin/incentive/create`,
            payload,
        );
    }

    getIncentiveByInvoice(invoiceId: any): Observable<any> {
        return this.http.get<any>(
            `${this.apiUrl}/admin/incentive/view/${invoiceId}`,
        );
    }

    updateIncentiveByInvoice(payload: any, invoiceId: any): Observable<any> {
        return this.http.patch<any>(
            `${this.apiUrl}/admin/incentive/update-by-invoice/${invoiceId}`,
            payload,
        );
    }

    getIncentiveList(page: number, params?: HttpParams): Observable<any> {
        return this.http.get<any>(
            `${this.apiUrl}/admin/incentive/list/${page}`,
            { params },
        );
    }

    buildListParams(filters: Record<string, any>): HttpParams {
        let params = new HttpParams();

        Object.entries(filters).forEach(([key, value]) => {
            if (value !== null && value !== undefined && value !== '') {
                params = params.set(key, value);
            }
        });

        return params;
    }
}
