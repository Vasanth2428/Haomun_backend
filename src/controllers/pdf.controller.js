const { generateReportPDF } = require('../services/pdf.service');

const createPDF = async (req, res) => {
  try {
    let summary, insights;
    if (req.method === 'GET') {
      ({ summary, insights } = req.query);
      insights = JSON.parse(insights || '{}');
    } else {
      ({ summary, insights } = req.body);
    }
    const pdfBuffer = await generateReportPDF(summary, insights);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="haomun-report.pdf"');
    res.send(pdfBuffer);
  } catch (error) {
    res.json({ success: false, error: error.message });
  }
};

module.exports = { createPDF };