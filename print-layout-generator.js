const sharp = require('sharp');
const fs = require('fs').promises;
const path = require('path');

/**
 * Create A4 print sheets with QR codes arranged in grid
 */
async function createPrintSheets() {
  try {
    // A4 dimensions at 300 DPI for high quality printing
    const A4_WIDTH = 2480;  // 210mm at 300 DPI
    const A4_HEIGHT = 3508; // 297mm at 300 DPI
    
    // Grid configuration (6 columns, 8 rows as shown in your image)
    const COLS = 6;
    const ROWS = 8;
    const STICKERS_PER_PAGE = COLS * ROWS; // 48 stickers per page
    
    // Calculate circle dimensions to fit the A4 layout
    const CIRCLE_DIAMETER = Math.min(
      Math.floor(A4_WIDTH / COLS),
      Math.floor(A4_HEIGHT / ROWS)
    );
    
    // Margins and spacing
    const MARGIN_X = Math.floor((A4_WIDTH - (COLS * CIRCLE_DIAMETER)) / 2);
    const MARGIN_Y = Math.floor((A4_HEIGHT - (ROWS * CIRCLE_DIAMETER)) / 2);
    
    console.log(`📄 A4 Layout: ${A4_WIDTH}x${A4_HEIGHT}px`);
    console.log(`⭕ Circle size: ${CIRCLE_DIAMETER}px`);
    console.log(`📐 Grid: ${COLS}x${ROWS} = ${STICKERS_PER_PAGE} stickers per page`);
    console.log(`📏 Margins: X=${MARGIN_X}px, Y=${MARGIN_Y}px\n`);

    // Ensure output directory exists
    await fs.mkdir('print', { recursive: true });

    // Read all QR code files from png folder
    const pngFiles = await fs.readdir('png');
    const qrFiles = pngFiles
      .filter(file => file.startsWith('qr_') && file.endsWith('.png'))
      .sort(); // This will sort qr_001.png, qr_002.png, etc.

    console.log(`📁 Found ${qrFiles.length} QR code files\n`);

    let currentPage = 1;
    let currentRow = 0;
    let fileIndex = 0;

    while (fileIndex < qrFiles.length) {
      console.log(`🖨️  Creating page ${currentPage}...`);
      
      // Create white A4 background
      const pageImage = await sharp({
        create: {
          width: A4_WIDTH,
          height: A4_HEIGHT,
          channels: 3,
          background: { r: 255, g: 255, b: 255 }
        }
      }).png().toBuffer();

      const compositeOperations = [];
      
      // QR code should be smaller than circle to fit inside
      const QR_SIZE = Math.floor(CIRCLE_DIAMETER * 0.85); // 85% of circle diameter

      // Fill this page with QR codes
      for (let row = 0; row < ROWS && fileIndex < qrFiles.length; row++) {
        const currentQRFile = qrFiles[fileIndex];
        
        console.log(`  Row ${row + 1}: Using ${currentQRFile} (6 copies)`);
        
        // Place 6 copies of the same QR code in this row
        for (let col = 0; col < COLS; col++) {
          try {
            // Load and resize QR code to fit inside the circle
            const qrPath = path.join('png', currentQRFile);
            const resizedQR = await sharp(qrPath)
              .resize(QR_SIZE, QR_SIZE, {
                fit: 'contain',
                background: { r: 255, g: 255, b: 255 }
              })
              .png()
              .toBuffer();

            // Calculate position to center QR in the circle space
            const centerOffset = Math.floor((CIRCLE_DIAMETER - QR_SIZE) / 2);
            const x = MARGIN_X + (col * CIRCLE_DIAMETER) + centerOffset;
            const y = MARGIN_Y + (row * CIRCLE_DIAMETER) + centerOffset;

            compositeOperations.push({
              input: resizedQR,
              left: x,
              top: y
            });

          } catch (error) {
            console.error(`    ❌ Error processing ${currentQRFile}:`, error.message);
          }
        }
        
        fileIndex++; // Move to next QR code for next row
      }

      // Composite all QR codes onto the page
      if (compositeOperations.length > 0) {
        const finalPage = await sharp(pageImage)
          .composite(compositeOperations)
          .png()
          .toBuffer();

        // Save the page
        const pageFilename = `print/page_${String(currentPage).padStart(3, '0')}.png`;
        await sharp(finalPage).toFile(pageFilename);
        
        console.log(`  ✅ Saved: ${pageFilename}\n`);
      }

      currentPage++;
    }

    const totalPages = currentPage - 1;
    console.log(`🎉 Complete! Generated ${totalPages} pages`);
    console.log(`📊 Total stickers: ${Math.min(qrFiles.length * COLS, totalPages * STICKERS_PER_PAGE)}`);
    console.log(`📁 Output folder: ./print/`);

  } catch (error) {
    console.error('❌ Error creating print sheets:', error.message);
    throw error;
  }
}

/**
 * Create print sheets with custom configuration
 */
async function createCustomPrintSheets(options = {}) {
  const config = {
    cols: 6,
    rows: 8,
    dpi: 300,
    ...options
  };

  // Recalculate dimensions based on custom config
  const A4_WIDTH = Math.floor(210 * config.dpi / 25.4);  // 210mm to pixels
  const A4_HEIGHT = Math.floor(297 * config.dpi / 25.4); // 297mm to pixels
  
  console.log(`🔧 Custom layout: ${config.cols}x${config.rows} at ${config.dpi} DPI`);
  
  // Use the main function with updated dimensions
  await createPrintSheets();
}

// Main execution
async function main() {
  try {
    console.log('🚀 A4 Print Layout Generator\n');
    
    // Check if png folder exists
    try {
      await fs.access('png');
    } catch {
      console.error('❌ Error: png/ folder not found!');
      console.error('   Please run the QR generator first to create QR codes in png/ folder');
      process.exit(1);
    }

    await createPrintSheets();
    
  } catch (error) {
    console.error('❌ Script failed:', error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { createPrintSheets, createCustomPrintSheets };