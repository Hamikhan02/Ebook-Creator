const express = require('express');
const Project = require('../models/Project');
const Chapter = require('../models/Chapter');
const { authMiddleware, projectOwnershipMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get export history for a project
router.get('/project/:projectId', authMiddleware, projectOwnershipMiddleware, async (req, res) => {
  try {
    // For now, we'll return a mock export history
    // In a real implementation, you'd have an Export model
    const exports = [
      {
        id: '1',
        format: 'pdf',
        status: 'completed',
        downloadUrl: '/api/exports/1/download',
        createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      },
      {
        id: '2',
        format: 'epub',
        status: 'processing',
        createdAt: new Date(Date.now() - 30 * 60 * 1000)
      }
    ];
    
    res.json({ exports });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch export history',
      message: error.message
    });
  }
});

// Create new export
router.post('/project/:projectId', authMiddleware, projectOwnershipMiddleware, async (req, res) => {
  try {
    const { format, options = {} } = req.body;
    
    if (!['pdf', 'epub'].includes(format)) {
      return res.status(400).json({
        error: 'Invalid format',
        message: 'Format must be either "pdf" or "epub"'
      });
    }
    
    // Check export permissions
    const collaborator = req.project.collaborators.find(
      collab => collab.user.toString() === req.user._id.toString() && collab.status === 'accepted'
    );
    
    if (!req.isOwner && (!collaborator || !collaborator.permissions.canExport)) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You do not have permission to export this project'
      });
    }
    
    // Get project data
    const project = await Project.findById(req.params.projectId)
      .populate('author', 'name email');
    
    const chapters = await Chapter.find({ projectId: req.params.projectId })
      .sort({ order: 1 });
    
    // Generate export content based on format
    const generateExportContent = (format, exportData) => {
      if (format === 'pdf' || format === 'epub') {
        // Generate HTML content for both PDF and EPUB
        const tableOfContents = exportData.options.includeTableOfContents 
          ? `
            <div class="table-of-contents">
              <h2>Table of Contents</h2>
              <ul>
                ${exportData.chapters.map((chapter, index) => 
                  `<li><a href="#chapter-${index + 1}">${chapter.title}</a></li>`
                ).join('')}
              </ul>
            </div>
          ` : '';

        const injectedCss = exportData.options.customCss ? `\n<style>\n${exportData.options.customCss}\n</style>` : '';
        return `
          <!DOCTYPE html>
          <html lang="en">
          <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>${exportData.project.title}</title>
            <style>
              body { 
                font-family: 'Georgia', serif; 
                line-height: 1.6; 
                max-width: 800px; 
                margin: 0 auto; 
                padding: 40px 20px; 
                color: #333; 
              }
              h1 { 
                font-size: 2.5em; 
                margin-bottom: 0.5em; 
                border-bottom: 3px solid #eee; 
                padding-bottom: 20px; 
              }
              h2 { 
                font-size: 1.8em; 
                margin-top: 40px; 
                margin-bottom: 20px; 
                color: #555; 
              }
              .meta { 
                color: #666; 
                font-style: italic; 
                margin-bottom: 30px; 
                padding: 15px; 
                background: #f9f9f9; 
                border-left: 4px solid #ccc; 
              }
              .chapter { 
                margin-bottom: 50px; 
                padding-top: 30px; 
                page-break-before: auto; 
              }
              .chapter-title {
                font-size: 1.5em;
                margin-bottom: 20px;
                color: #444;
                border-bottom: 1px solid #ddd;
                padding-bottom: 10px;
              }
              .chapter-content {
                text-align: justify;
              }
              .chapter-content p {
                margin-bottom: 1em;
              }
              .table-of-contents {
                margin: 30px 0;
                padding: 20px;
                background: #f5f5f5;
                border-radius: 5px;
              }
              .table-of-contents ul {
                list-style-type: none;
                padding-left: 0;
              }
              .table-of-contents li {
                margin: 8px 0;
                padding-left: 20px;
              }
              .table-of-contents a {
                text-decoration: none;
                color: #333;
              }
              .table-of-contents a:hover {
                color: #0066cc;
              }
              .stats {
                font-size: 0.9em;
                color: #666;
                margin-top: 10px;
              }
              @media print {
                body { margin: 0; padding: 20px; }
                .chapter { page-break-before: always; }
                .chapter:first-child { page-break-before: avoid; }
              }
            </style>
            ${injectedCss}
          </head>
          <body>
            <h1>${exportData.project.title}</h1>
            ${exportData.project.coverImage ? `
            <div style="margin: 20px 0; text-align: center;">
              <img src="${exportData.project.coverImage}" alt="Book Cover" style="max-width: 100%; height: auto; border: 1px solid #ddd; border-radius: 6px;" />
            </div>
            ` : ''}
            
            <div class="meta">
              <strong>Author:</strong> ${exportData.project.author}<br>
              <strong>Exported:</strong> ${new Date().toLocaleDateString()}<br>
              <strong>Chapters:</strong> ${exportData.chapters.length}<br>
              <strong>Total Word Count:</strong> ${exportData.chapters.reduce((sum, ch) => sum + (ch.wordCount || 0), 0)} words
            </div>

            ${tableOfContents}

            <div class="chapters">
              ${exportData.chapters.map((chapter, index) => `
                <div class="chapter" id="chapter-${index + 1}">
                  <h2 class="chapter-title">${chapter.title}</h2>
                  <div class="chapter-content">
                    ${chapter.content || '<p><em>No content available for this chapter.</em></p>'}
                  </div>
                  <div class="stats">
                    Word count: ${chapter.wordCount || 0} | 
                    Reading time: ${chapter.estimatedReadTime || 0} min
                  </div>
                </div>
              `).join('')}
            </div>

            <footer style="margin-top: 50px; padding-top: 20px; border-top: 1px solid #eee; text-align: center; color: #666;">
              <p>Generated by E-Book Maker on ${new Date().toLocaleDateString()}</p>
            </footer>
          </body>
          </html>
        `;
      }
      return '';
    };

    // Create export data structure
    const exportData = {
      project: {
        title: project.title,
        description: project.description,
        author: project.author.name,
        createdAt: project.createdAt,
        coverImage: project.coverImage,
        metadata: project.metadata,
        settings: project.settings
      },
      chapters: chapters.map(chapter => ({
        title: chapter.title,
        content: chapter.content,
        order: chapter.order,
        wordCount: chapter.wordCount,
        estimatedReadTime: chapter.estimatedReadTime
      })),
      format,
      options: {
        includeImages: options.includeImages !== false,
        includeTableOfContents: options.includeTableOfContents !== false,
        customCss: options.customCss || null
      }
    };
    
    // Generate the export content
    const exportContent = generateExportContent(format, exportData);

    // Persist HTML content and also generate binary outputs as needed
    const exportId = Date.now().toString();
    const exportResponse = {
      id: exportId,
      format,
      status: 'completed',
      content: exportContent,
      downloadUrl: `/api/exports/${exportId}/download`,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      project: {
        title: exportData.project.title,
        author: exportData.project.author
      },
      stats: {
        chapters: exportData.chapters.length,
        wordCount: exportData.chapters.reduce((sum, ch) => sum + (ch.wordCount || 0), 0)
      }
    };
    
    // Update project export count
    await req.project.updateStatistics({
      exportCount: (req.project.statistics.exportCount || 0) + 1
    });
    
    // Store export content temporarily (in a real app, you'd use a database or file storage)
    global.exports = global.exports || {};
    global.exports[exportId] = {
      ...exportResponse,
      content: exportContent
    };
    
    console.log(`Export ${exportId} created successfully for project "${exportData.project.title}"`);
    
    res.status(201).json({
      message: 'Export created successfully',
      export: exportResponse
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to create export',
      message: error.message
    });
  }
});

// Get export status
router.get('/:exportId/status', authMiddleware, async (req, res) => {
  try {
    // Mock export status
    const exportId = req.params.exportId;
    const mockExport = {
      id: exportId,
      format: 'pdf',
      status: Math.random() > 0.3 ? 'completed' : 'processing',
      progress: Math.min(100, Math.floor(Math.random() * 100) + 50),
      createdAt: new Date(Date.now() - 60 * 1000),
      ...(Math.random() > 0.3 && {
        completedAt: new Date(),
        downloadUrl: `/api/exports/${exportId}/download`,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      })
    };
    
    res.json({ export: mockExport });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch export status',
      message: error.message
    });
  }
});

// Download export
router.get('/:exportId/download', authMiddleware, async (req, res) => {
  try {
    const exportId = req.params.exportId;
    
    console.log(`=== DOWNLOAD EXPORT DEBUG ===`);
    console.log(`Export ID: ${exportId}`);
    console.log(`Global exports available:`, Object.keys(global.exports || {}));
    
    // Get export from temporary storage
    const exportData = global.exports && global.exports[exportId];
    
    if (!exportData) {
      console.log(`Export ${exportId} not found in storage`);
      return res.status(404).json({
        error: 'Export not found',
        message: 'The requested export does not exist or has expired'
      });
    }
    
    console.log(`Found export data for ${exportId}:`, {
      format: exportData.format,
      hasContent: !!exportData.content,
      contentLength: exportData.content?.length,
      projectTitle: exportData.project?.title
    });
    
    // Check if export has expired
    if (new Date() > new Date(exportData.expiresAt)) {
      console.log(`Export ${exportId} has expired`);
      delete global.exports[exportId];
      return res.status(410).json({
        error: 'Export expired',
        message: 'The requested export has expired'
      });
    }
    
    // Set appropriate headers based on format
    const format = exportData.format;
    const cleanTitle = exportData.project.title.replace(/[^a-zA-Z0-9\s\-_]/g, '').replace(/\s+/g, '_');
    const fileExtension = format === 'epub' ? 'epub' : format === 'pdf' ? 'pdf' : 'html';
    const filename = `${cleanTitle}_${format}.${fileExtension}`;
    
    // Set CORS headers
    res.setHeader('Access-Control-Allow-Origin', 'http://localhost:5173');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    
    console.log(`Serving export ${exportId} for download: ${filename}`);
    console.log(`Content length: ${exportData.content.length} characters`);

    try {
      if (format === 'pdf') {
        const puppeteer = require('puppeteer');
        const browser = await puppeteer.launch({ headless: 'new' });
        const page = await browser.newPage();
        await page.setContent(exportData.content, { waitUntil: 'networkidle0' });
        const pdfBuffer = await page.pdf({ format: 'A4', printBackground: true });
        await browser.close();
        res.setHeader('Content-Type', 'application/pdf');
        return res.send(pdfBuffer);
      }
      if (format === 'epub') {
        const JSZip = require('jszip');
        const zip = new JSZip();
        // Minimal EPUB structure
        zip.file('mimetype', 'application/epub+zip');
        zip.folder('META-INF').file('container.xml', `<?xml version="1.0"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`);
        const oebps = zip.folder('OEBPS');
        oebps.file('index.xhtml', exportData.content);
        oebps.file('content.opf', `<?xml version="1.0" encoding="UTF-8"?>
<package version="2.0" unique-identifier="BookId" xmlns="http://www.idpf.org/2007/opf">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:opf="http://www.idpf.org/2007/opf">
    <dc:title>${exportData.project.title}</dc:title>
    <dc:language>en</dc:language>
    <dc:creator>${exportData.project.author}</dc:creator>
    <dc:identifier id="BookId">urn:uuid:${exportId}</dc:identifier>
  </metadata>
  <manifest>
    <item id="index" href="index.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine toc="ncx">
    <itemref idref="index"/>
  </spine>
</package>`);
        const buffer = await zip.generateAsync({ type: 'nodebuffer' });
        res.setHeader('Content-Type', 'application/epub+zip');
        return res.send(buffer);
      }
    } catch (err) {
      console.error('Binary export failed, falling back to HTML:', err);
    }

    // Fallback to HTML
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.send(exportData.content);
  } catch (error) {
    console.error('Download export error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({
      error: 'Failed to download export',
      message: error.message
    });
  }
});

// Delete export
router.delete('/:exportId', authMiddleware, async (req, res) => {
  try {
    const exportId = req.params.exportId;
    
    // In a real implementation, you'd:
    // 1. Verify the export exists and belongs to the user
    // 2. Delete the export record from the database
    // 3. Delete the physical file
    
    res.json({
      message: 'Export deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to delete export',
      message: error.message
    });
  }
});

// Get export formats and options
router.get('/formats', authMiddleware, (req, res) => {
  try {
    const formats = {
      pdf: {
        name: 'PDF',
        description: 'Portable Document Format - great for printing and sharing',
        options: {
          pageSize: ['A4', 'A5', 'Letter'],
          includeImages: true,
          includeTableOfContents: true,
          customCss: false
        }
      },
      epub: {
        name: 'EPUB',
        description: 'Electronic Publication - ideal for e-readers',
        options: {
          includeImages: true,
          includeTableOfContents: true,
          customCss: true
        }
      }
    };
    
    res.json({ formats });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch export formats',
      message: error.message
    });
  }
});

module.exports = router; 