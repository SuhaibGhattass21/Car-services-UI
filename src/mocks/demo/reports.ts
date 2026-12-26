import type { Component } from '@/shared/api/types';
import { say } from './kit';

type Metric = Component<'metric'>;
const m = (code: string, value: number, unit: Metric['unit'], count: number, group?: string): Metric =>
  ({
    code,
    ...(unit === 'egp' ? { signed_amount: value } : { value }),
    unit,
    count,
    ...(group ? { group } : {}),
  }) as Metric;

/** Thirty days of the demo company. The codes are translated on the page. */
export const metrics: Record<string, Metric[]> = {
  funnel: [m('calls', 412, 'count', 412), m('reviewed', 371, 'count', 412), m('confirmed', 268, 'count', 412), m('closed', 231, 'count', 412)],
  response: [m('median_response', 21, 'minutes', 268), m('p90_response', 44, 'minutes', 268), m('median_dispatch', 6, 'minutes', 268)],
  operations: [m('roadside_jobs', 143, 'count', 143), m('tow_jobs', 89, 'count', 89), m('home_visits', 36, 'count', 36), m('delays', 11, 'count', 11)],
  backlog: [m('waiting_dispatch', 2, 'count', 2), m('waiting_quote', 3, 'count', 3), m('waiting_part', 4, 'count', 4), m('waiting_quality', 2, 'count', 2), m('waiting_payment', 5, 'count', 5)],
  quotations: [m('quotes_sent', 118, 'count', 118), m('quotes_accepted', 92, 'count', 118), m('quotes_declined', 17, 'count', 118), m('accept_rate', 78, 'percent', 118)],
  quality: [m('first_pass_rate', 93, 'percent', 104), m('checks_done', 104, 'count', 104), m('returned_repairs', 7, 'count', 104)],
  callbacks: [m('callbacks_opened', 6, 'count', 231), m('callback_rate', 2.6, 'percent', 231), m('warranty_claims', 3, 'count', 231)],
  satisfaction: [m('average_rating', 4.7, 'count', 186), m('answered_surveys', 186, 'count', 231), m('five_stars', 142, 'count', 186), m('one_or_two_stars', 6, 'count', 186)],
  finance: [m('received', 68_450_000, 'egp', 402), m('invoiced', 74_120_000, 'egp', 231), m('refunded', 1_235_000, 'egp', 9)],
  payables: [m('owed_suppliers', 9_820_000, 'egp', 14), m('owed_workshops', 4_160_000, 'egp', 6), m('owed_towing', 1_930_000, 'egp', 5)],
  profitability: [m('income', 74_120_000, 'egp', 231), m('direct_cost', 48_930_000, 'egp', 231), m('margin', 25_190_000, 'egp', 231)],
  workforce: [m('tasks_done', 1284, 'count', 1284, 'output'), m('on_time_rate', 91, 'percent', 1284, 'output'), m('manager_rating', 4.4, 'count', 27, 'evaluation')],
  accountant: [m('cash_received', 21_300_000, 'egp', 161), m('instapay_received', 47_150_000, 'egp', 241), m('open_invoices', 5_670_000, 'egp', 18), m('cash_difference', -25_000, 'egp', 2)],
}; // prettier-ignore

/** Fourteen days, oldest first. Hand-made: a quiet Friday, a busy Sunday, a slow climb. */
export const daily = {
  requests: [11, 14, 9, 17, 15, 13, 16, 12, 18, 10, 19, 17, 16, 21],
  jobs: [7, 9, 6, 11, 10, 8, 11, 9, 13, 7, 13, 12, 11, 14],
  income: [1_920, 2_310, 1_480, 2_760, 2_440, 2_180, 2_620, 2_050, 2_980, 1_610, 3_120, 2_870, 2_740, 3_260].map((x) => x * 1000),
  spending: [1_210, 1_390, 1_020, 1_640, 1_580, 1_450, 1_610, 1_340, 1_790, 1_080, 1_880, 1_760, 1_690, 1_910].map((x) => x * 1000),
  response: [27, 25, 24, 26, 23, 24, 22, 23, 21, 22, 20, 21, 20, 19],
  firstPass: [88, 90, 89, 91, 90, 92, 91, 90, 93, 92, 93, 94, 92, 93],
  rating: [4.4, 4.5, 4.4, 4.6, 4.5, 4.6, 4.6, 4.5, 4.7, 4.6, 4.7, 4.7, 4.8, 4.7],
}; // prettier-ignore
export const services = [
  { label: say('Battery', 'البطارية'), value: 64 }, { label: say('Tow', 'السحب'), value: 58 }, { label: say('Brakes', 'الفرامل'), value: 47 }, { label: say('Tyres', 'الإطارات'), value: 41 }, { label: say('Engine', 'المحرك'), value: 33 }, { label: say('Others', 'أخرى'), value: 25 },
]; // prettier-ignore
