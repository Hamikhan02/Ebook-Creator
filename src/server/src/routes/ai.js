const express = require('express');
const fetch = require('node-fetch');
// FIXED: Use require instead of import
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

let writeGood;
try {
    writeGood = require('write-good'); 
} catch (e) {
    writeGood = null;
}

// Utility: basic heuristic summary fallback
function heuristicSummarize(htmlOrText, maxSentences = 5) {
    try {
        const text = (htmlOrText || '')
            .replace(/<[^>]*>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
        if (!text) return '';
        const sentences = text
            .split(/(?<=[.!?])\s+/)
            .filter(s => s && s.length > 2);
        const first = sentences.slice(0, maxSentences).join(' ');
        return first || text.slice(0, 500);
    } catch (e) {
        return '';
    }
}

async function callOpenAISummarize(text) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) return null;
    try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
                messages: [
                    { role: 'system', content: 'You are an assistant that concisely summarizes book chapters into 3-7 bullet points followed by a 2-3 sentence overview.' },
                    { role: 'user', content: `Summarize this chapter content succinctly:\n\n${text}` }
                ],
                temperature: 0.3,
                max_tokens: 400
            })
        });
        if (!response.ok) return null;
        const data = await response.json();
        const summary = data?.choices?.[0]?.message?.content?.trim();
        return summary || null;
    } catch (err) {
        return null;
    }
}

// POST /api/ai/summarize
router.post('/summarize', authMiddleware, async (req, res) => {
    try {
        const { text } = req.body;
        if (!text || typeof text !== 'string') {
            return res.status(400).json({ error: 'Invalid input', message: 'text is required' });
        }
        const ai = await callOpenAISummarize(text);
        const summary = ai || heuristicSummarize(text, 5);
        return res.json({ summary, provider: ai ? 'openai' : 'heuristic' });
    } catch (error) {
        return res.status(500).json({ error: 'Failed to summarize', message: error.message });
    }
});

// Simple grammar/style suggestion fallback: naive tips
function heuristicSuggestions(htmlOrText) {
    const text = (htmlOrText || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    const suggestions = [];
    if (!text) return ['Add more content so we can analyze grammar, style, and tone.'];

    const words = text.split(/\s+/).filter(Boolean);
    const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean);
    const paragraphs = text.split(/\n\s*\n/);

    const avgSentenceLength = words.length / Math.max(1, sentences.length);
    const longSentences = sentences.filter(s => s.split(/\s+/).length > 30);
    const adverbMatches = text.match(/\b\w+ly\b/gi) || [];
    const passiveMatches = text.match(/\b(?:is|are|was|were|be|been|being)\s+\w+(?:ed|en)\b/gi) || [];
    const fillerCount = (text.match(/\b(very|really|just|that)\b/gi) || []).length;
    const exclamations = (text.match(/!/g) || []).length;

    const stop = new Set(['the','a','an','and','or','but','if','in','on','at','to','of','for','with','as','by','is','are','was','were','be','been','being','it','this','that','these','those','i','you','he','she','we','they']);
    const freq = new Map();
    for (const w of words.map(w => w.toLowerCase().replace(/[^a-z']/g, ''))) {
        if (!w || stop.has(w)) continue;
        freq.set(w, (freq.get(w) || 0) + 1);
    }
    const topRepeats = [...freq.entries()].filter(([,c]) => c >= 5).sort((a,b) => b[1]-a[1]).slice(0,3).map(([w]) => w);

    if (avgSentenceLength > 22) {
        suggestions.push('Split long sentences (aim for 14–20 words on average) to improve readability.');
    }
    if (longSentences.length >= 1) {
        suggestions.push(`Break up ${longSentences.length} very long sentence${longSentences.length>1?'s':''} (>30 words).`);
    }
    if (paragraphs.some(p => p.split(/\s+/).length > 120)) {
        suggestions.push('Divide very long paragraphs into smaller chunks, each focused on one idea.');
    }
    if (adverbMatches.length > Math.max(8, Math.floor(words.length * 0.05))) {
        suggestions.push('Reduce heavy use of -ly adverbs; prefer precise verbs and nouns.');
    }
    if (passiveMatches.length > 5) {
        suggestions.push('Minimize passive voice (forms of "to be" + past participle); use active voice where possible.');
    }
    if (fillerCount > 6) {
        suggestions.push('Cut filler words like "very", "really", "just", and extra "that" for tighter prose.');
    }
    if (exclamations > 3) {
        suggestions.push('Limit exclamation marks; convey emphasis with word choice and structure.');
    }
    if (topRepeats.length > 0) {
        suggestions.push(`Avoid repeating words like ${topRepeats.map(w => '"'+w+'"').join(', ')}; vary vocabulary.`);
    }

    if (suggestions.length < 5) {
        const fallbacks = [
            'Use specific, concrete nouns and strong verbs to clarify meaning.',
            'Tighten intros and conclusions; remove redundancies for better flow.',
            'Ensure consistent tense and narrative perspective throughout.',
            'Add informative subheadings to guide readers through sections.',
            'Read the text aloud to identify awkward phrasing and pacing issues.'
        ];
        for (const tip of fallbacks) {
            if (suggestions.length >= 5) break;
            suggestions.push(tip);
        }
    }

    const unique = Array.from(new Set(suggestions.map(s => s.trim()))).filter(Boolean);
    return unique.slice(0, 10);
}

async function callOpenAISuggestions(text, goals) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) return null;
    try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
                messages: [
                    { role: 'system', content: 'You are an editor. Provide concrete grammar/style/tone suggestions with examples. Return concise bullet points.' },
                    { role: 'user', content: `Text:\n${text}\n\nGoals (optional): ${goals || 'clarity'}\nReturn: 5-10 actionable suggestions.` }
                ],
                temperature: 0.4,
                max_tokens: 500
            })
        });
        if (!response.ok) return null;
        const data = await response.json();
        const content = data?.choices?.[0]?.message?.content?.trim();
        return content || null;
    } catch (err) {
        return null;
    }
}

// POST /api/ai/suggest
router.post('/suggest', authMiddleware, async (req, res) => {
    try {
        const { text, goals } = req.body;
        if (!text || typeof text !== 'string') {
            return res.status(400).json({ error: 'Invalid input', message: 'text is required' });
        }
        if (writeGood) {
            try {
                const results = writeGood(text, { passive: true, illusion: true, thereIs: true, so: true });
                if (Array.isArray(results) && results.length > 0) {
                    const wg = results
                        .slice(0, 10)
                        .map(r => (r && r.reason ? r.reason : 'Consider rephrasing this sentence.'));
                    return res.json({ suggestions: wg, provider: 'write-good' });
                }
            } catch (e) {
                // fall through
            }
        }

        const ai = await callOpenAISuggestions(text, goals);
        let suggestions = ai ? ai.split('\n').map(s => s.trim()).filter(Boolean) : heuristicSuggestions(text);
        if (!Array.isArray(suggestions) || suggestions.length === 0) {
            suggestions = heuristicSuggestions(text);
        }
        return res.json({ suggestions, provider: ai ? 'openai' : 'heuristic' });
    } catch (error) {
        return res.status(500).json({ error: 'Failed to generate suggestions', message: error.message });
    }
});

// POST /api/ai/alt-text
router.post('/alt-text', authMiddleware, async (req, res) => {
    try {
        const { filename, description } = req.body;
        const base = (description || filename || 'image').toString().replace(/[-_]/g, ' ');
        const alt = `Illustration: ${base.trim()}`;
        return res.json({ altText: alt });
    } catch (error) {
        return res.status(500).json({ error: 'Failed to generate alt text', message: error.message });
    }
});

// POST /api/ai/cover (placeholder)
router.post('/cover', authMiddleware, async (req, res) => {
    try {
        const { prompt } = req.body;
        const seed = encodeURIComponent((prompt || 'book cover').slice(0, 50));
        const url = `https://picsum.photos/seed/${seed}/640/960`;
        return res.json({ imageUrl: url, provider: 'placeholder' });
    } catch (error) {
        return res.status(500).json({ error: 'Failed to generate cover', message: error.message });
    }
});

// FIXED: Use module.exports instead of export default
module.exports = router;