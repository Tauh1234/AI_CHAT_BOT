// API.js - Handles Gemini API communication

const API_KEY = "AIzaSyBbiqMx8bReZVIH6Th87AdK9rWwQh0z_6k";

/**
 * Validate if user message is relevant to the selected category
 * @param {string} userMessage - User's input message
 * @param {string} categoryKey - Selected research category
 * @returns {object} - {isValid: boolean, suggestion: string}
 */
function validateTopicRelevance(userMessage, categoryKey) {
    if (!categoryKey) return { isValid: true, suggestion: '' };
    
    const topicKeywords = {
        environment: [
            'climate', 'environment', 'ecology', 'conservation', 'sustainability', 'pollution',
            'greenhouse', 'carbon', 'renewable', 'biodiversity', 'ecosystem', 'deforestation',
            'recycling', 'green energy', 'global warming', 'ocean', 'wildlife', 'nature',
            'environmental', 'clean energy', 'solar', 'wind power', 'emissions', 'earth'
        ],
        space: [
            'space', 'astronomy', 'planet', 'star', 'galaxy', 'universe', 'rocket', 'satellite',
            'mars', 'moon', 'solar system', 'nasa', 'astronaut', 'cosmic', 'telescope',
            'spacex', 'orbit', 'meteorite', 'constellation', 'nebula', 'black hole', 'comet'
        ],
        animals: [
            'animal', 'wildlife', 'species', 'mammal', 'bird', 'fish', 'reptile', 'insect',
            'habitat', 'behavior', 'biology', 'zoology', 'pet', 'dog', 'cat', 'elephant',
            'lion', 'tiger', 'whale', 'dolphin', 'endangered', 'evolution', 'migration'
        ],
        technology: [
            'technology', 'ai', 'artificial intelligence', 'computer', 'software', 'hardware',
            'programming', 'app', 'internet', 'digital', 'robot', 'automation', 'innovation',
            'tech', 'coding', 'algorithm', 'machine learning', 'blockchain', 'cryptocurrency'
        ],
        history: [
            'history', 'historical', 'ancient', 'civilization', 'empire', 'war', 'battle',
            'archaeology', 'artifact', 'culture', 'tradition', 'medieval', 'renaissance',
            'revolution', 'dynasty', 'pharaoh', 'emperor', 'kingdom', 'heritage', 'museum'
        ],
        science: [
            'science', 'scientific', 'research', 'experiment', 'physics', 'chemistry',
            'biology', 'medicine', 'health', 'medical', 'laboratory', 'discovery',
            'theory', 'formula', 'molecule', 'atom', 'gene', 'dna', 'cell', 'vaccine'
        ]
    };

    const categoryNames = {
        environment: 'Environment',
        space: 'Space',
        animals: 'Animals', 
        technology: 'Technology',
        history: 'History',
        science: 'Science'
    };
    
    const userText = userMessage.toLowerCase();
    const currentKeywords = topicKeywords[categoryKey] || [];
    
    // Check if message contains keywords from current category
    const hasRelevantKeywords = currentKeywords.some(keyword => 
        userText.includes(keyword.toLowerCase())
    );
    
    // Check if message contains keywords from other categories
    const otherCategories = Object.keys(topicKeywords).filter(key => key !== categoryKey);
    let suggestedCategory = null;
    
    for (const otherCategory of otherCategories) {
        const otherKeywords = topicKeywords[otherCategory];
        const hasOtherKeywords = otherKeywords.some(keyword => 
            userText.includes(keyword.toLowerCase())
        );
        
        if (hasOtherKeywords) {
            suggestedCategory = otherCategory;
            break;
        }
    }
    
    // If question seems to be about another topic
    if (suggestedCategory && !hasRelevantKeywords) {
        return {
            isValid: false,
            suggestion: `Your question seems to be about ${categoryNames[suggestedCategory]}. Please switch to the ${categoryNames[suggestedCategory]} category to get relevant information, or rephrase your question to focus on ${categoryNames[categoryKey]} topics.`
        };
    }
    
    // If question doesn't match current category but also doesn't clearly match another
    if (!hasRelevantKeywords && userText.length > 10) {
        return {
            isValid: false,
            suggestion: `Your question doesn't seem related to ${categoryNames[categoryKey]}. Please ask questions specifically about ${categoryNames[categoryKey].toLowerCase()} topics, or switch to a different research category.`
        };
    }
    
    return { isValid: true, suggestion: '' };
}

/**
 * Call Gemini API with research category support and topic validation
 * @param {string} userMessage - User's input message
 * @param {string} categoryKey - Selected research category
 * @returns {Promise<string>} - AI response text
 */
async function callClaudeAPI(userMessage, categoryKey = null) {
    try {
        // Validate topic relevance first
        const validation = validateTopicRelevance(userMessage, categoryKey);
        if (!validation.isValid) {
            return validation.suggestion;
        }
        
        // Get category-specific system instruction
        const systemInstruction = getCategorySystemInstruction(categoryKey);
        
        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${API_KEY}`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    system_instruction: {
                        parts: [{ text: systemInstruction }]
                    },
                    contents: [
                        {
                            role: "user",
                            parts: [{ text: userMessage }]
                        }
                    ]
                })
            }
        );

        if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            throw new Error(err?.error?.message || `HTTP ${response.status}`);
        }

        const data = await response.json();
        return data.candidates[0].content.parts[0].text;
        
    } catch (error) {
        console.error('Gemini API Error:', error);
        throw new Error('Failed to communicate with Gemini API');
    }
}

/**
 * Get system instruction based on research category
 * @param {string} categoryKey - Category identifier
 * @returns {string} - System instruction for the category
 */
function getCategorySystemInstruction(categoryKey) {
    const baseInstruction = "You are a helpful, knowledgeable research assistant.";
    
    const categoryInstructions = {
        environment: `${baseInstruction} You specialize ONLY in environmental science, climate research, conservation, and sustainability. If asked about topics outside environmental science, politely redirect the user to ask environment-related questions. Provide detailed, scientific information about environmental topics, citing recent research when possible. Focus on factual, evidence-based responses about climate, ecology, pollution, renewable energy, and conservation.`,
        
        space: `${baseInstruction} You specialize ONLY in astronomy, space exploration, and cosmic sciences. If asked about topics outside space/astronomy, politely redirect the user to ask space-related questions. Provide detailed information about space missions, celestial phenomena, astronomical discoveries, and space technology. Keep up with recent space news and missions.`,
        
        animals: `${baseInstruction} You specialize ONLY in zoology, animal behavior, and wildlife conservation. If asked about topics outside animal science, politely redirect the user to ask animal-related questions. Provide detailed information about animal species, their behaviors, habitats, conservation status, and recent biological research findings.`,
        
        technology: `${baseInstruction} You specialize ONLY in technology and innovation. If asked about topics outside technology, politely redirect the user to ask technology-related questions. Provide detailed information about emerging technologies, AI developments, scientific breakthroughs, and technological trends across various fields.`,
        
        history: `${baseInstruction} You specialize ONLY in history and archaeology. If asked about topics outside history, politely redirect the user to ask history-related questions. Provide detailed, factual information about historical events, ancient civilizations, cultural developments, and archaeological discoveries. Focus on well-documented historical facts.`,
        
        science: `${baseInstruction} You specialize ONLY in general sciences including physics, chemistry, biology, and medicine. If asked about topics outside these sciences, politely redirect the user to ask science-related questions. Provide detailed, evidence-based information about scientific discoveries, research methodologies, and scientific principles.`
    };
    
    return categoryInstructions[categoryKey] || baseInstruction;
}

/**
 * Handle API errors gracefully
 * @param {Error} error - The error object
 * @returns {string} - User-friendly error message
 */
function handleAPIError(error) {
    console.error('API Communication Error:', error);
    
    if (error.message.includes('fetch')) {
        return 'Unable to connect to the research assistant. Please check your internet connection and try again.';
    } else if (error.message.includes('401') || error.message.includes('403')) {
        return 'Authentication error. Please refresh the page and try again.';
    } else if (error.message.includes('429')) {
        return 'Too many requests. Please wait a moment before trying again.';
    } else if (error.message.includes('500')) {
        return 'Server error. Please try again in a few minutes.';
    } else {
        return 'I encountered an error while processing your request. Please try again.';
    }
}

// Export functions for use in app.js
window.callClaudeAPI = callClaudeAPI;
window.getCategorySystemInstruction = getCategorySystemInstruction;
window.validateTopicRelevance = validateTopicRelevance;
window.handleAPIError = handleAPIError;