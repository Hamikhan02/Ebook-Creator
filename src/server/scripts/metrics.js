// C:\Ebook\src\server\scripts\metrics.js

/**
 * Enhanced tokenization for OCR text matching
 * More lenient with punctuation and OCR errors
 */
function tokenizeOCR(text) {
    if (!text || typeof text !== 'string') return [];
    
    return text
        .toLowerCase()
        // Keep letters, numbers, and basic symbols
        .replace(/[^\w\s$%+\-@.#&,/]/g, ' ')
        .split(/\s+/)
        .filter(token => token.length > 0)
        .map(token => token.replace(/^[^\w]+|[^\w]+$/g, ''))
        .filter(token => token.length > 0);
}

/**
 * Simple tokenization for exact matching
 */
function tokenizeExact(text) {
    if (!text || typeof text !== 'string') return [];
    
    return text
        .toLowerCase()
        .replace(/[^\w\s]/g, ' ')
        .split(/\s+/)
        .filter(token => token.length > 1); // Only keep words with 2+ characters
}

/**
 * Calculate string similarity using Levenshtein distance approximation
 */
function calculateStringSimilarity(str1, str2) {
    if (str1 === str2) return 1.0;
    if (!str1 || !str2) return 0.0;
    
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;
    
    // If lengths are very different, similarity is low
    if (longer.length > shorter.length * 2) return 0.0;
    
    // Check if one string contains the other
    if (longer.includes(shorter)) {
        return shorter.length / longer.length;
    }
    
    // Simple character matching
    let matches = 0;
    const minLength = Math.min(str1.length, str2.length);
    
    for (let i = 0; i < minLength; i++) {
        if (str1[i] === str2[i]) matches++;
    }
    
    return matches / Math.max(str1.length, str2.length);
}

/**
 * Main F1 calculation function with multiple matching strategies
 */
export function calculateF1(groundTruthText, extractedText, options = {}) {
    const {
        usePartialMatching = true,
        similarityThreshold = 0.7,
        tokenizer = 'ocr'
    } = options;

    if (!groundTruthText || !extractedText) {
        return { precision: 0, recall: 0, f1: 0 };
    }

    // Choose tokenizer
    const tokenize = tokenizer === 'exact' ? tokenizeExact : tokenizeOCR;
    const gtTokens = tokenize(groundTruthText);
    const predTokens = tokenize(extractedText);

    // Edge cases
    if (gtTokens.length === 0 && predTokens.length === 0) {
        return { precision: 1.0, recall: 1.0, f1: 1.0 };
    }
    if (gtTokens.length === 0 || predTokens.length === 0) {
        return { precision: 0.0, recall: 0.0, f1: 0.0 };
    }

    let truePositives = 0;
    const usedPredIndices = new Set();

    if (usePartialMatching) {
        // Partial matching: allow similar words to match
        for (const gtToken of gtTokens) {
            let bestMatchIndex = -1;
            let bestSimilarity = 0;

            for (let i = 0; i < predTokens.length; i++) {
                if (usedPredIndices.has(i)) continue;
                
                const similarity = calculateStringSimilarity(gtToken, predTokens[i]);
                if (similarity > bestSimilarity && similarity >= similarityThreshold) {
                    bestSimilarity = similarity;
                    bestMatchIndex = i;
                }
            }

            if (bestMatchIndex !== -1) {
                truePositives++;
                usedPredIndices.add(bestMatchIndex);
            }
        }
    } else {
        // Exact matching: only identical words count
        const gtSet = new Set(gtTokens);
        for (const predToken of predTokens) {
            if (gtSet.has(predToken)) {
                truePositives++;
            }
        }
    }

    const precision = truePositives / predTokens.length;
    const recall = truePositives / gtTokens.length;
    const f1 = (precision + recall === 0) ? 0 : (2 * precision * recall) / (precision + recall);

    return {
        precision: Math.round(precision * 10000) / 10000,
        recall: Math.round(recall * 10000) / 10000,
        f1: Math.round(f1 * 10000) / 10000,
        truePositives,
        groundTruthTokens: gtTokens.length,
        predictedTokens: predTokens.length
    };
}

/**
 * Simple F1 score only (for compatibility)
 */
export function calculateSimpleF1(groundTruthText, extractedText) {
    const result = calculateF1(groundTruthText, extractedText, {
        usePartialMatching: true,
        similarityThreshold: 0.6 // More lenient threshold
    });
    return result.f1;
}

/**
 * Field-based F1 calculation for structured documents
 */
export function calculateFieldLevelF1(groundTruthFields, extractedText) {
    if (!groundTruthFields || !Array.isArray(groundTruthFields)) {
        return { fieldF1: 0, matchedFields: 0, totalFields: 0 };
    }

    let totalF1 = 0;
    let matchedFields = 0;

    for (const field of groundTruthFields) {
        const fieldText = field.ground_truth_text || field.value || '';
        if (fieldText) {
            const fieldResult = calculateF1(fieldText, extractedText);
            totalF1 += fieldResult.f1;
            if (fieldResult.f1 > 0) {
                matchedFields++;
            }
        }
    }

    const fieldF1 = groundTruthFields.length > 0 ? totalF1 / groundTruthFields.length : 0;

    return {
        fieldF1: Math.round(fieldF1 * 10000) / 10000,
        matchedFields,
        totalFields: groundTruthFields.length
    };
}

/**
 * Calculate accuracy based on exact field matching
 */
export function calculateFieldAccuracy(groundTruthFields, extractedText) {
    if (!groundTruthFields || !Array.isArray(groundTruthFields)) {
        return 0;
    }

    let correctFields = 0;

    for (const field of groundTruthFields) {
        const fieldText = field.ground_truth_text || field.value || '';
        if (fieldText && extractedText.toLowerCase().includes(fieldText.toLowerCase())) {
            correctFields++;
        }
    }

    return groundTruthFields.length > 0 ? correctFields / groundTruthFields.length : 0;
}

/**
 * Comprehensive document evaluation
 */
export function evaluateDocument(groundTruth, extractedText) {
    const results = {
        overall: { precision: 0, recall: 0, f1: 0 },
        fieldLevel: { fieldF1: 0, matchedFields: 0, totalFields: 0 },
        fieldAccuracy: 0
    };

    // Calculate overall F1
    if (groundTruth.full_text) {
        results.overall = calculateF1(groundTruth.full_text, extractedText);
    }

    // Calculate field-level metrics
    if (groundTruth.fields && Array.isArray(groundTruth.fields)) {
        results.fieldLevel = calculateFieldLevelF1(groundTruth.fields, extractedText);
        results.fieldAccuracy = calculateFieldAccuracy(groundTruth.fields, extractedText);
    }

    return results;
}

// Export utility functions
export { tokenizeOCR, tokenizeExact, calculateStringSimilarity };