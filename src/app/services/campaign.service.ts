import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
    providedIn: 'root',
})
export class CampaignService {
    private apiUrl = environment.apiBaseUrl;

    constructor(private http: HttpClient) {}

    createCampaign(formData: any): Observable<any> {
        const apiUrl = `${this.apiUrl}/admin/campaign/create`;
        return this.http.post<any>(apiUrl, formData);
    }

    updateCampaign(formData: any, campaignId: any): Observable<any> {
        const apiUrl = `${this.apiUrl}/admin/campaign/update/${campaignId}`;
        return this.http.patch<any>(apiUrl, formData);
    }

    getCampaignList(page: number, params?: HttpParams): Observable<any> {
        const url = `${this.apiUrl}/admin/campaign/list/${page}`;
        return this.http.get<any>(url, { params });
    }

    getCampaignById(campaignId: number, params?: HttpParams): Observable<any> {
        const url = `${this.apiUrl}/admin/campaign/view/${campaignId}`;
        return this.http.get<any>(url, { params });
    }
}
