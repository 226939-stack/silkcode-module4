import { formatNumber, formatRM, monthLabel, toNumber } from './format'

const BRAND = [14, 107, 80]
const BRAND_SOFT = [227, 241, 236]
const INK = [16, 35, 28]
const MUTED = [102, 120, 113]
const LINE = [223, 231, 227]
const ZEBRA = [247, 250, 248]

function share(total, part) {
  const t = toNumber(total)
  if (t <= 0) return '-'
  return `${((toNumber(part) / t) * 100).toFixed(1)}%`
}

// Builds and downloads the F08 monthly report as a branded PDF (F09 frontend export).
// jsPDF is loaded on demand so it does not weigh down the initial page bundle.
export async function downloadMonthlyReportPdf({ month, monthly, byCategory = [], byCostCenter = [] }) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const margin = 40
  const contentWidth = pageWidth - margin * 2

  const total = toNumber(monthly?.total_amount)
  const paid = toNumber(monthly?.total_paid)
  const outstanding = toNumber(monthly?.total_outstanding)
  const count = toNumber(monthly?.expense_count)
  const generatedOn = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

  // Header band
  doc.setFillColor(BRAND[0], BRAND[1], BRAND[2])
  doc.rect(0, 0, pageWidth, 88, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8.5)
  doc.text('SILKCODE SDN. BHD.  |  MODULE 4: UTILITIES & OPERATING EXPENSES', margin, 28)
  doc.setFontSize(21)
  doc.text('Monthly Expense Report', margin, 55)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.text(`${monthLabel(month)}  |  IKES Nanding Enterprise`, margin, 73)
  doc.setFontSize(8.5)
  doc.text(`Generated on ${generatedOn}`, pageWidth - margin, 73, { align: 'right' })

  // KPI boxes
  const kpis = [
    ['Total expenses', formatRM(total)],
    ['Amount paid', formatRM(paid)],
    ['Outstanding', formatRM(outstanding)],
    ['Transactions', formatNumber(count)],
  ]
  const gap = 10
  const boxWidth = (contentWidth - gap * 3) / 4
  const boxTop = 100
  kpis.forEach(([label, value], index) => {
    const x = margin + index * (boxWidth + gap)
    doc.setFillColor(243, 247, 245)
    doc.roundedRect(x, boxTop, boxWidth, 54, 8, 8, 'F')
    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2])
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7)
    doc.text(label.toUpperCase(), x + 12, boxTop + 20)
    doc.setTextColor(INK[0], INK[1], INK[2])
    doc.setFontSize(13)
    doc.text(value, x + 12, boxTop + 40)
  })

  let y = boxTop + 54 + 22

  const tableTheme = {
    theme: 'striped',
    styles: { fontSize: 8.5, cellPadding: 5, textColor: INK, lineColor: LINE, lineWidth: 0.5 },
    headStyles: { fillColor: BRAND, textColor: [255, 255, 255], fontSize: 8, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: ZEBRA },
    footStyles: { fillColor: BRAND_SOFT, textColor: INK, fontStyle: 'bold' },
    margin: { left: margin, right: margin },
  }

  function sectionHeading(title) {
    if (y > pageHeight - 120) {
      doc.addPage()
      y = 60
    }
    doc.setTextColor(BRAND[0], BRAND[1], BRAND[2])
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11.5)
    doc.text(title, margin, y)
    y += 10
  }

  function emptyNote() {
    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2])
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.text('No expenses were recorded for this month.', margin, y + 10)
    y += 30
  }

  // 1) Spending by category
  sectionHeading('Spending by category')
  if (byCategory.length === 0) {
    emptyNote()
  } else {
    autoTable(doc, {
      ...tableTheme,
      startY: y,
      head: [['Category', 'Transactions', 'Total (MYR)', 'Share']],
      body: byCategory.map((row) => [
        row.category_name || '-',
        String(row.expense_count ?? ''),
        toNumber(row.total_amount).toFixed(2),
        share(total, row.total_amount),
      ]),
      foot: [['Total', String(count), total.toFixed(2), '100%']],
      columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } },
    })
    y = (doc.lastAutoTable?.finalY ?? y) + 18
  }

  // 2) Spending by cost centre
  sectionHeading('Spending by cost centre')
  if (byCostCenter.length === 0) {
    emptyNote()
  } else {
    autoTable(doc, {
      ...tableTheme,
      startY: y,
      head: [['Cost centre', 'Transactions', 'Total (MYR)', 'Share']],
      body: byCostCenter.map((row) => [
        row.cost_center_name || '-',
        String(row.expense_count ?? ''),
        toNumber(row.total_amount).toFixed(2),
        share(total, row.total_amount),
      ]),
      foot: [['Total', String(count), total.toFixed(2), '100%']],
      columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } },
    })
    y = (doc.lastAutoTable?.finalY ?? y) + 18
  }

  // 3) Payment status breakdown
  const statusRows = monthly?.by_payment_status || []
  sectionHeading('Payment status breakdown')
  if (statusRows.length === 0) {
    emptyNote()
  } else {
    autoTable(doc, {
      ...tableTheme,
      startY: y,
      head: [['Payment status', 'Transactions', 'Total (MYR)', 'Share']],
      body: statusRows.map((row) => [
        row.payment_status || '-',
        String(row.expense_count ?? ''),
        toNumber(row.total_amount).toFixed(2),
        share(total, row.total_amount),
      ]),
      columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } },
    })
    y = (doc.lastAutoTable?.finalY ?? y) + 18
  }

  // 4) Summary notes
  sectionHeading('Summary')
  doc.setTextColor(INK[0], INK[1], INK[2])
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  const summaryLines = [
    `Total expenses recorded: ${formatRM(total)} across ${count} transaction(s).`,
    `Amount paid: ${formatRM(paid)} (${share(total, paid)} of total).`,
    `Outstanding balance: ${formatRM(outstanding)}.`,
    `Average per transaction: ${count > 0 ? formatRM(total / count) : 'RM 0.00'}.`,
  ]
  summaryLines.forEach((line) => {
    doc.text(`-  ${line}`, margin, y + 10)
    y += 14
  })

  // Footer on every page
  const pages = doc.internal.getNumberOfPages()
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page)
    doc.setDrawColor(LINE[0], LINE[1], LINE[2])
    doc.line(margin, pageHeight - 40, pageWidth - margin, pageHeight - 40)
    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2])
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.5)
    doc.text(
      'SilkCode Sdn. Bhd.  |  Module 4: Utilities & Operating Expenses  |  IKES Nanding Enterprise',
      margin,
      pageHeight - 27
    )
    doc.text(`Page ${page} of ${pages}`, pageWidth - margin, pageHeight - 27, { align: 'right' })
  }

  doc.save(`SilkCode-Monthly-Report-${month}.pdf`)
}
