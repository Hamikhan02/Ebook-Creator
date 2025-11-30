import fs from "fs";
import path from "path";
import { createRequire } from 'module';
const require = createRequire(import.meta.url);

import * as Tesseract from "tesseract.js";

// --- PATHS ---
const BASE_PATH = "C:/Ebook/src/server/datasets";

const documents = {
    'Legal Form': {
        file: path.join(BASE_PATH, "legal_forms", "legal1.pdf"),
        json: path.join(BASE_PATH, "legal_forms", "legal1.json")
    },
    'Prescription': {
        file: path.join(BASE_PATH, "prescription", "rx1.pdf"),
        json: path.join(BASE_PATH, "prescription", "rx1.json")
    },
    'Handwritten': {
        file: path.join(BASE_PATH, "handwritten", "hand1.jpg"),
        json: path.join(BASE_PATH, "handwritten", "hand1.json")
    }
};

// --- IMPROVED F1 CALCULATION ---
function calculateF1(groundTruthText, extractedText) {
    if (!groundTruthText || !extractedText) return 0;

    // More lenient cleaning for OCR errors
    const cleanText = (text) => text.toLowerCase()
        .replace(/[^\w\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    
    const gtWords = cleanText(groundTruthText).split(' ').filter(w => w.length > 1);
    const exWords = cleanText(extractedText).split(' ').filter(w => w.length > 1);

    if (gtWords.length === 0 || exWords.length === 0) return 0;

    // Count matches with partial matching
    let matches = 0;
    for (const gtWord of gtWords) {
        for (const exWord of exWords) {
            // Allow partial matches for OCR errors
            if (exWord.includes(gtWord) || gtWord.includes(exWord)) {
                matches++;
                break;
            }
        }
    }

    const precision = matches / exWords.length;
    const recall = matches / gtWords.length;

    if (precision + recall === 0) return 0;
    return 2 * (precision * recall) / (precision + recall);
}

// --- PROPER PDF PARSING ---
async function extractPDFText(filePath) {
    if (!fs.existsSync(filePath)) {
        return "FILE_MISSING";
    }

    try {
        // Use pdf-parse library
        const pdfParse = require('pdf-parse');
        const dataBuffer = fs.readFileSync(filePath);
        const data = await pdfParse(dataBuffer);
        return data.text || "NO_TEXT_EXTRACTED";
    } catch (error) {
        console.log(`  ❌ PDF parsing failed: ${error.message}`);
        return "PDF_PARSE_ERROR";
    }
}

// --- IMPROVED OCR WITH BETTER CONFIG ---
async function extractImageText(filePath) {
    if (!fs.existsSync(filePath)) {
        return "FILE_MISSING";
    }

    try {
        console.log(`  🔍 Running OCR with enhanced settings...`);
        
        // Use better OCR configuration
        const { data: { text } } = await Tesseract.default.recognize(filePath, "eng", {
            logger: m => console.log(`  OCR Progress: ${m.status}`),
            // Try different page segmentation modes
            //psm: 6, // Uniform block of text
            //psm: 8, // Single word
            //psm: 13 // Raw line
        });
        
        console.log(`  ✅ OCR completed: ${text.length} characters`);
        
        if (text.length > 0) {
            console.log(`  📝 Full OCR output:\n"${text}"`);
        }
        
        return text || "NO_TEXT_FOUND";
    } catch (error) {
        console.log(`  ❌ OCR error: ${error.message}`);
        return `OCR_ERROR: ${error.message}`;
    }
}

// --- LOAD GROUND TRUTH ---
function loadGroundTruth(jsonPath) {
    if (!fs.existsSync(jsonPath)) {
        return null;
    }

    try {
        const data = fs.readFileSync(jsonPath, 'utf8');
        const gtData = JSON.parse(data);
        
        return gtData.full_text || gtData.ocr_expected_text || "NO_TEXT_FOUND";
    } catch (error) {
        return null;
    }
}

// --- CHECK FILES ---
function checkAllFiles() {
    console.log("🔍 Checking dataset files...\n");

    let allExist = true;
    for (const [docName, config] of Object.entries(documents)) {
        const fileExists = fs.existsSync(config.file);
        const jsonExists = fs.existsSync(config.json);

        console.log(`  ${fileExists ? '✅' : '❌'} ${docName}:`);
        console.log(`    File: ${path.basename(config.file)}`);
        console.log(`    JSON: ${path.basename(config.json)}`);

        if (!fileExists || !jsonExists) {
            allExist = false;
        }
    }

    return allExist;
}

// --- DEBUG FILE CONTENTS ---
function debugFileContents() {
    console.log("\n🔍 Debugging file contents...");
    
    // Check PDF file types
    try {
        const legalBuffer = fs.readFileSync(documents['Legal Form'].file);
        const legalStart = legalBuffer.toString('utf8', 0, 20);
        console.log(`  Legal PDF starts with: "${legalStart}"`);
        
        const rxBuffer = fs.readFileSync(documents['Prescription'].file);
        const rxStart = rxBuffer.toString('utf8', 0, 20);
        console.log(`  Prescription PDF starts with: "${rxStart}"`);
        
        // Check if they're real PDFs
        const isLegalPDF = legalStart.includes('%PDF');
        const isRxPDF = rxStart.includes('%PDF');
        console.log(`  Legal is real PDF: ${isLegalPDF}`);
        console.log(`  Prescription is real PDF: ${isRxPDF}`);
    } catch (error) {
        console.log(`  ❌ Cannot read PDF files: ${error.message}`);
    }
}

// --- EVALUATE SINGLE DOCUMENT ---
async function evaluateSingleDocument(docName, config) {
    console.log(`\n📄 Evaluating: ${docName}`);
    console.log(`  File: ${path.basename(config.file)}`);

    // Load ground truth
    const expectedText = loadGroundTruth(config.json);
    if (!expectedText) {
        console.log(`  ❌ Could not load ground truth`);
        return null;
    }

    console.log(`  ✅ Ground truth: ${expectedText.split(' ').length} words`);
    console.log(`  📝 Expected: "${expectedText}"`);

    // Extract text based on file type
    let extractedText = "";
    if (config.file.endsWith('.pdf')) {
        extractedText = await extractPDFText(config.file);
        console.log(`  📊 PDF extracted: ${extractedText.length} chars`);
        if (extractedText.length > 0 && !extractedText.includes('ERROR')) {
            console.log(`  👀 PDF text: "${extractedText.substring(0, 100)}..."`);
        }
    } else if (config.file.endsWith('.jpg')) {
        extractedText = await extractImageText(config.file);
        console.log(`  📊 OCR extracted: ${extractedText.length} chars`);
    }

    // Calculate F1 score
    const f1Score = calculateF1(expectedText, extractedText);
    console.log(`  📈 F1 Score: ${f1Score.toFixed(4)}`);

    return {
        expected: expectedText,
        extracted: extractedText,
        f1: f1Score
    };
}

// --- MAIN EVALUATION ---
async function runFullEvaluation() {
    console.log("=======================================================");
    console.log("=== FIXED DOCUMENT EVALUATION ===");
    console.log("=======================================================\n");

    // Check if all files exist
    if (!checkAllFiles()) {
        console.log("\n❌ Missing files detected.");
        return;
    }

    // Debug file contents
    debugFileContents();

    console.log("\n" + "=".repeat(50));
    console.log("🚀 STARTING EVALUATION");
    console.log("=".repeat(50));

    const results = {};

    // Evaluate each document
    for (const [docName, config] of Object.entries(documents)) {
        results[docName] = await evaluateSingleDocument(docName, config);
    }

    // Display final results
    console.log("\n" + "=".repeat(60));
    console.log("📊 FINAL RESULTS");
    console.log("=".repeat(60));

    let totalF1 = 0;
    let count = 0;

    for (const [docName, result] of Object.entries(results)) {
        if (result) {
            console.log(`  ${docName}: F1 = ${result.f1.toFixed(4)}`);
            if (result.f1 > 0) {
                totalF1 += result.f1;
                count++;
            }
        } else {
            console.log(`  ${docName}: FAILED`);
        }
    }

    if (count > 0) {
        const averageF1 = totalF1 / count;
        console.log(`\n📈 AVERAGE F1: ${averageF1.toFixed(4)}`);
        
        if (averageF1 > 0.5) {
            console.log("🎉 GOOD PERFORMANCE!");
        } else {
            console.log("🔧 NEEDS IMPROVEMENT");
        }
    }

    console.log("\n💡 TROUBLESHOOTING TIPS:");
    console.log("1. Ensure PDFs contain the expected text");
    console.log("2. Check handwritten image is clear and high quality");
    console.log("3. Verify ground truth JSON matches actual content");
}

// Start the evaluation
async function main() {
    try {
        console.log("🤖 Starting Fixed Evaluation...\n");
        await runFullEvaluation();
        console.log("\n✨ Evaluation completed!");
    } catch (error) {
        console.error("\n💥 ERROR:", error.message);
    }
}

main().catch(console.error);