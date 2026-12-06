import type { Statement } from '@app/owner-portal/owner-portal.service'
import { SharedLayout } from './shared-layout'

const day = (date: Date | string) => new Date(date).toISOString().slice(0, 10)

export const PortalScreen = ({ statement }: { statement: Statement }) => (
  <SharedLayout title="My account">
    <h1 safe>{statement.client.name}</h1>
    <p safe>{statement.client.address}</p>
    <p safe>Meters: {statement.meters.join(', ')}</p>
    <p>
      Pending balance: <strong safe>CRC {String(statement.balance)}</strong>
    </p>

    <h2>Invoices and consumption</h2>
    <div class="table">
      <table>
        <thead>
          <tr>
            <th>Period</th>
            <th>Consumption (m³)</th>
            <th>Total</th>
            <th>Balance</th>
            <th>Due</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {statement.invoices.map((invoice) => (
            <tr>
              <td safe>{invoice.period}</td>
              <td safe>{String(invoice.consumptionM3)}</td>
              <td safe>{String(invoice.total)}</td>
              <td safe>{String(invoice.balance)}</td>
              <td safe>{day(invoice.dueAt)}</td>
              <td>{invoice.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>

    <h2>Payments</h2>
    <div class="table">
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Amount</th>
            <th>Method</th>
          </tr>
        </thead>
        <tbody>
          {statement.payments.map((payment) => (
            <tr>
              <td safe>{day(payment.recordedAt)}</td>
              <td safe>{String(payment.amount)}</td>
              <td>{payment.method}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>

    <form method="post" action="/auth/logout">
      <button type="submit">Sign out</button>
    </form>
  </SharedLayout>
)
