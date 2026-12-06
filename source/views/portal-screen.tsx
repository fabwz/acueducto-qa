import type { Statement } from '@app/owner-portal/owner-portal.service'
import { SharedLayout } from './shared-layout'

const day = (date: Date | string) => new Date(date).toISOString().slice(0, 10)

export const PortalScreen = ({ statement }: { statement: Statement }) => (
  <SharedLayout title="My account">
    <h1 safe>{statement.client.name}</h1>
    <p class="muted" safe>
      {statement.client.address}
    </p>

    <div class="summary">
      <section class="card">
        <span class="muted">Pending balance</span>
        <strong safe>CRC {String(statement.balance)}</strong>
      </section>
      <section class="card">
        <span class="muted">Meters</span>
        <strong safe>{statement.meters.join(', ')}</strong>
      </section>
    </div>

    <section class="card">
      <h2>Invoices and consumption</h2>
      {statement.invoices.length ? (
        <div class="table">
          <table>
            <thead>
              <tr>
                <th>Period</th>
                <th class="number">Consumption (m³)</th>
                <th class="number">Total (CRC)</th>
                <th class="number">Balance (CRC)</th>
                <th>Due</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {statement.invoices.map((invoice) => (
                <tr>
                  <td safe>{invoice.period}</td>
                  <td class="number" safe>{String(invoice.consumptionM3)}</td>
                  <td class="number" safe>{String(invoice.total)}</td>
                  <td class="number" safe>{String(invoice.balance)}</td>
                  <td safe>{day(invoice.dueAt)}</td>
                  <td>
                    <span class={`badge ${invoice.status}`}>{invoice.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p class="muted">No invoices yet.</p>
      )}
    </section>

    <section class="card">
      <h2>Payments</h2>
      {statement.payments.length ? (
        <div class="table">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th class="number">Amount (CRC)</th>
                <th>Method</th>
              </tr>
            </thead>
            <tbody>
              {statement.payments.map((payment) => (
                <tr>
                  <td safe>{day(payment.recordedAt)}</td>
                  <td class="number" safe>{String(payment.amount)}</td>
                  <td>{payment.method}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p class="muted">No payments yet.</p>
      )}
    </section>

    <form class="actions" method="post" action="/auth/logout">
      <button type="submit">Sign out</button>
    </form>
  </SharedLayout>
)
