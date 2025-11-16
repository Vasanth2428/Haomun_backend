const { PDFDocument, rgb } = require('pdf-lib');

const generateReportPDF = async (summary, insights) => {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage();
  const { width, height } = page.getSize();

  page.drawText('HaoMun Report', {
    x: 50,
    y: height - 50,
    size: 20,
    color: rgb(0, 0, 0)
  });

  page.drawText(`Summary: ${summary}`, {
    x: 50,
    y: height - 100,
    size: 12,
    maxWidth: width - 100
  });

  page.drawText(`Insights: ${JSON.stringify(insights, null, 2)}`, {
    x: 50,
    y: height - 200,
    size: 10,
    maxWidth: width - 100
  });

  const pdfBytes = await pdfDoc.save();
  return pdfBytes;
};

module.exports = { generateReportPDF };