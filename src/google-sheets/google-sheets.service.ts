import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { google, sheets_v4 } from 'googleapis';

export interface InputQueueRow {
  rowIndex: number;
  id: string;
  brand: string;
  contentType: string;
  shamanName: string;
  inputDate: string;
  status: string;
}

export interface OutputLogRow {
  id: string;
  processedAt: string;
  platform: string;
  resultUrl: string;
  status: string;
}

export interface KpiRow {
  date: string;
  automation: number;
  contentOutput: number;
  partnerPipeline: number;
  trafficSeed: number;
  legalBudget: number;
}

@Injectable()
export class GoogleSheetsService implements OnModuleInit {
  private readonly logger = new Logger(GoogleSheetsService.name);
  private sheets: sheets_v4.Sheets;
  private spreadsheetId: string;

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit() {
    this.spreadsheetId = this.configService.get<string>('googleSheets.spreadsheetId');
    const serviceAccountJson = this.configService.get<string>('googleSheets.serviceAccountJson');

    if (!serviceAccountJson) {
      this.logger.warn('GOOGLE_SERVICE_ACCOUNT_JSON not set — Google Sheets integration disabled');
      return;
    }

    try {
      const credentials = JSON.parse(serviceAccountJson);
      const auth = new google.auth.GoogleAuth({
        credentials,
        scopes: ['https://www.googleapis.com/auth/spreadsheets'],
      });
      this.sheets = google.sheets({ version: 'v4', auth: await auth.getClient() as any });
      this.logger.log('Google Sheets client initialized ✅');
    } catch (error) {
      this.logger.error(`Google Sheets init error: ${error.message}`);
    }
  }

  async getPendingInputQueue(): Promise<InputQueueRow[]> {
    if (!this.sheets) return [];

    try {
      const res = await this.sheets.spreadsheets.values.get({
        spreadsheetId: this.spreadsheetId,
        range: 'Input Queue!A2:F',
      });

      const rows = res.data.values || [];
      return rows
        .map((row, i) => ({
          rowIndex: i + 2,
          id: row[0] || '',
          brand: row[1] || '',
          contentType: row[2] || '',
          shamanName: row[3] || '',
          inputDate: row[4] || '',
          status: row[5] || '대기',
        }))
        .filter(r => r.status === '대기' && r.id);
    } catch (error) {
      this.logger.error(`Error reading Input Queue: ${error.message}`);
      return [];
    }
  }

  async updateInputQueueStatus(rowIndex: number, status: string) {
    if (!this.sheets) return;
    try {
      await this.sheets.spreadsheets.values.update({
        spreadsheetId: this.spreadsheetId,
        range: `Input Queue!F${rowIndex}`,
        valueInputOption: 'RAW',
        requestBody: { values: [[status]] },
      });
    } catch (error) {
      this.logger.error(`Error updating row ${rowIndex}: ${error.message}`);
    }
  }

  async appendOutputLog(row: OutputLogRow) {
    if (!this.sheets) return;
    try {
      await this.sheets.spreadsheets.values.append({
        spreadsheetId: this.spreadsheetId,
        range: 'Output Log!A:E',
        valueInputOption: 'RAW',
        requestBody: {
          values: [[row.id, row.processedAt, row.platform, row.resultUrl, row.status]],
        },
      });
    } catch (error) {
      this.logger.error(`Error appending Output Log: ${error.message}`);
    }
  }

  async appendErrorLog(id: string, errorCode: string, errorMessage: string) {
    if (!this.sheets) return;
    try {
      await this.sheets.spreadsheets.values.append({
        spreadsheetId: this.spreadsheetId,
        range: 'Error Log!A:E',
        valueInputOption: 'RAW',
        requestBody: {
          values: [[id, new Date().toISOString(), errorCode, errorMessage, '미처리']],
        },
      });
    } catch (error) {
      this.logger.error(`Error appending Error Log: ${error.message}`);
    }
  }

  async updateKpi(kpi: Partial<KpiRow>) {
    if (!this.sheets) return;
    try {
      const today = new Date().toISOString().split('T')[0];
      await this.sheets.spreadsheets.values.append({
        spreadsheetId: this.spreadsheetId,
        range: 'KPI!A:F',
        valueInputOption: 'RAW',
        requestBody: {
          values: [[
            kpi.date || today,
            kpi.automation || 0,
            kpi.contentOutput || 0,
            kpi.partnerPipeline || 0,
            kpi.trafficSeed || 0,
            kpi.legalBudget || 0,
          ]],
        },
      });
    } catch (error) {
      this.logger.error(`Error updating KPI: ${error.message}`);
    }
  }
}
