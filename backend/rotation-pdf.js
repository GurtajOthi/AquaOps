'use strict';

// A one-page sheet a supervisor can print and post at the facility. It renders a
// published rotation only: the same rows employees see, grouped by stand, with the
// recorded coverage gaps kept visible instead of quietly dropped.
const PDFDocument = require('pdfkit');

const civil = value => String(value || '').replace('T', ' ');
const clock = value => civil(value).slice(11);

function build(publication, { demo = false } = {}) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 44 });
    const chunks = [];
    doc.on('data', chunk => chunks.push(chunk));
    doc.on('error', reject);
    doc.on('end', () => resolve(Buffer.concat(chunks)));

    doc.fontSize(18).fillColor('#0d2b31').text(publication.title || 'Rotation');
    doc.moveDown(0.2).fontSize(10).fillColor('#4a6266')
      .text(`${publication.location || 'Facility'} · ${civil(publication.plan.start)} to ${civil(publication.plan.end)}`);
    if (demo) doc.text('Fictional demonstration records. Not a real facility rotation.');

    const zones = new Map((publication.plan.zones || []).map(zone => [zone.id, zone.name || 'Stand']));
    const rows = publication.rows || [];
    const stands = rows.filter(row => row.kind === 'stand');
    const breaks = rows.filter(row => row.kind === 'break');

    doc.moveDown(0.8).fontSize(13).fillColor('#0d2b31').text('Stands');
    if (!stands.length) doc.fontSize(10).fillColor('#4a6266').text('No stand assignments recorded.');
    for (const row of stands) {
      doc.fontSize(10).fillColor('#000')
        .text(`${clock(row.start)}–${clock(row.end)}  ${row.zoneName || zones.get(row.zoneId) || 'Stand'}  ${row.staffName || row.staffId}`);
    }

    doc.moveDown(0.6).fontSize(13).fillColor('#0d2b31').text('Breaks');
    if (!breaks.length) doc.fontSize(10).fillColor('#4a6266').text('No breaks recorded.');
    for (const row of breaks) {
      doc.fontSize(10).fillColor('#000').text(`${clock(row.start)}–${clock(row.end)}  ${row.staffName || row.staffId}`);
    }

    if ((publication.gaps || []).length) {
      doc.moveDown(0.6).fontSize(13).fillColor('#7a3b00').text('Recorded coverage gaps');
      for (const gap of publication.gaps) {
        doc.fontSize(10).fillColor('#000')
          .text(`${clock(gap.start)}–${clock(gap.end)}  ${zones.get(gap.zoneId) || 'Stand'}  missing ${gap.missing}`);
      }
    }

    doc.moveDown(1).fontSize(8).fillColor('#4a6266')
      .text(`Published ${civil(publication.publishedAt)} by ${publication.publishedBy || 'a supervisor'}. ` +
        'Coverage is a comparison with the minimums a supervisor entered, not a staffing or safety determination.');
    doc.end();
  });
}

module.exports = { build };
