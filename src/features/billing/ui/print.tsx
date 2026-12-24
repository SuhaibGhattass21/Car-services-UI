'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { Money, Ref } from '@/shared/ui/data';
import { QueryView } from '@/shared/ui/query-view';
import { receiptQuery, summaryQuery } from '../api';

/** The customer-safe statement and receipt: reference, revision, lines as billed, nothing internal. Prints on A4. */
export function PrintInvoice({ id }: { id: string }) {
  const t = useTranslations('invoices');
  const summary = useQuery(summaryQuery(id));
  const receipt = useQuery(receiptQuery(id));
  return (
    <QueryView query={summary} empty={t('empty')}>
      {(s) => (
        <article className="print-sheet grid gap-4" aria-label={t('printTitle')}>
          <header className="flex items-center justify-between gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-light.svg" alt="" className="h-10" />
            <Button className="print:hidden" onClick={() => window.print()}>
              {t('print')}
            </Button>
          </header>
          <hr className="print-rule" />
          <h1 className="text-2xl font-bold">
            <Ref>{s.ref}</Ref>{' '}
            <span className="text-base font-normal">{t('revision', { n: s.revision })}</span>
          </h1>
          <table className="w-full text-start" aria-label={t('lines')}>
            <thead>
              <tr className="text-sm">
                <th className="py-1 text-start font-semibold">{t('description')}</th>
                <th className="py-1 text-start font-semibold">{t('qty')}</th>
                <th className="py-1 text-start font-semibold">{t('price')}</th>
                <th className="py-1 text-start font-semibold">{t('lineTotal')}</th>
              </tr>
            </thead>
            <tbody>
              {s.lines.map((l) => (
                <tr key={l.id} className="border-t border-line">
                  <td className="py-1">{l.description}</td>
                  <td className="py-1">{l.qty}</td>
                  <td className="py-1">
                    <Money minor={l.price} />
                  </td>
                  <td className="py-1">
                    <Money minor={l.total} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <dl className="grid gap-1 justify-self-end text-sm">
            <div className="flex justify-between gap-6">
              <dt>{t('discount')}</dt>
              <dd>
                <Money minor={s.discount} />
              </dd>
            </div>
            <div className="flex justify-between gap-6">
              <dt>{t('taxes')}</dt>
              <dd>
                <Money minor={s.taxes} />
              </dd>
            </div>
            <div className="flex justify-between gap-6 font-bold">
              <dt>{t('total')}</dt>
              <dd>
                <Money minor={s.total} />
              </dd>
            </div>
            <div className="flex justify-between gap-6">
              <dt>{t('paid')}</dt>
              <dd>
                <Money minor={s.paid} />
              </dd>
            </div>
            <div className="flex justify-between gap-6 font-bold">
              <dt>{t('outstanding')}</dt>
              <dd>
                <Money minor={s.outstanding} />
              </dd>
            </div>
          </dl>
          {receipt.data && receipt.data.payments.length > 0 && (
            <section aria-label={t('receipt')} className="print-sheet-part grid gap-1">
              <hr className="print-rule" />
              <h2 className="font-semibold">{t('receipt')}</h2>
              <ul className="grid gap-1 text-sm">
                {receipt.data.payments.map((p) => (
                  <li key={p.payment} className="flex justify-between gap-4">
                    <span>{t(`methods.${p.method}`)}</span>
                    <Money minor={p.amount} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>
      )}
    </QueryView>
  );
}
