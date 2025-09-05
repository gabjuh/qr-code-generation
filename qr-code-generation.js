const QRCode = require('qrcode');
const sharp = require('sharp');

/**
 * Generate QR code with number below - simple and clean
 * @param {string} text - The text/URL to encode
 * @param {number} number - The number to display (without #)
 * @param {string} filename - Output filename
 */
async function generateQR(text, number, filename = 'qr') {
  try {
    // Configuration
    const TOTAL_SIZE = 400;
    const QR_HEIGHT = Math.floor(TOTAL_SIZE * 4/5); // Top 2/3 for QR
    const TEXT_HEIGHT = TOTAL_SIZE - QR_HEIGHT;     // Bottom 1/3 for text
    const MARGIN = 0;
    const OUTPUT_FOLDER = 'png'
    
    // Generate QR code as PNG buffer
    const qrBuffer = await QRCode.toBuffer(text, {
      width: QR_HEIGHT - (MARGIN * 2),
      margin: 1,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      },
      errorCorrectionLevel: 'M'
    });

    // Create SVG for the text
    const fontSize = 90;
    const numberText = `#${number}`;
    
    const textSvg = `
      <svg width="${TOTAL_SIZE}" height="${TEXT_HEIGHT}">
        <text x="${TOTAL_SIZE/2}" y="${TEXT_HEIGHT/2 + fontSize - 60}" 
              text-anchor="middle" 
              font-family="Arial, sans-serif" 
              font-size="${fontSize}" 
              font-weight="bold" 
              fill="black">${numberText}</text>
      </svg>
    `;

    // Convert text SVG to PNG
    const textBuffer = await sharp(Buffer.from(textSvg))
      .png()
      .toBuffer();

    // Create white background
    const background = await sharp({
      create: {
        width: TOTAL_SIZE,
        height: TOTAL_SIZE,
        channels: 3,
        background: { r: 255, g: 255, b: 255 }
      }
    }).png().toBuffer();

    // Get QR code dimensions to center it
    const qrImage = sharp(qrBuffer);
    const qrMetadata = await qrImage.metadata();
    const qrX = Math.floor((TOTAL_SIZE - qrMetadata.width) / 2);

    // Composite everything together
    const result = await sharp(background)
      .composite([
        {
          input: qrBuffer,
          top: MARGIN,
          left: qrX
        },
        {
          input: textBuffer,
          top: QR_HEIGHT,
          left: 0
        }
      ])
      .png()
      .toBuffer();

    const numberLength = number.toString().length
    const completeCharsWithNulls = numberLength === 1 ? '00' : 
      numberLength === 2 ? '0' : ''

    // Save final image
    const outputFile = `${OUTPUT_FOLDER}/${filename}_${completeCharsWithNulls + number}.png`;
    await sharp(result).toFile(outputFile);
    
    console.log(`✅ Generated: ${outputFile}`);
    console.log(`📱 QR: ${text}`);
    console.log(`🔢 Number: #${number}`);
    
    return outputFile;
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    throw error;
  }
}

/**
 * Generate batch of QR codes
 */
async function generateBatch(startNumber, count) {
  console.log(`🔄 Generating ${count} QR codes...\n`);
  
  for (let i = 0; i < count; i++) {
    const number = startNumber + i;
    const url = `${number}`;
    await generateQR(url, number, 'qr');
    console.log(''); // Empty line between each
  }
  
  console.log(`🎉 Done! Generated ${count} QR codes.`);
}

// Example usage
async function main() {
  
  // Uncomment for batch generation:
  await generateBatch(1, 200);
}

if (require.main === module) {
  main();
}

module.exports = { generateQR, generateBatch };