const fs = require('fs');
const fileDialog = require('node-file-dialog');
const pdf = require('pdf-parse');

// Dictionary of keywords to scan for (Tailored for DevOps and Engineering)
const KEYWORD_DICTIONARY = {
    languages: [
        'javascript', 'typescript', 'python', 'java', 'c\\+\\+', 'c#', 'golang', 
        'rust', 'php', 'ruby', 'html', 'css', 'sql', 'bash'
    ],
    skills: [
        'docker', 'kubernetes', 'jenkins', 'aws', 'linux', 'git', 'github', 'devops', 
        'redis', 'graphql', 'rest api', 'ci/cd', 'microservices', 'websockets'
    ],
    frameworksAndDatabases: [
        'react', 'node\\.js', 'nodejs', 'express', 'next\\.js', 'nextjs', 'vue', 'angular',
        'fastapi', 'django', 'mongodb', 'postgresql', 'mysql', 'sqlite', 'tailwind'
    ],
    projectDomains: [
        'real-time', 'automation', 'machine learning', 'authentication', 'web scraping', 
        'data visualization', 'collaboration', 'backend', 'ecosystem', 'pipeline'
    ]
};

/**
 * Normalizes text and matches it against the taxonomy dictionary
 */
function extractKeywords(resumeText) {
    const lowercaseResume = resumeText.toLowerCase();
    const extractedLanguages = new Set();
    const extractedSkills = new Set();
    const extractedFrameworksAndDatabases = new Set();
    const extractedDomains = new Set();

    // 1. Extract Languages
    KEYWORD_DICTIONARY.languages.forEach(lang => {
        const regex = new RegExp(`\\b${lang}\\b`, 'gi');
        if (regex.test(lowercaseResume)) {
            let name = lang.replace('\\+\\+', 'C++').replace('#', 'C#');
            extractedLanguages.add(name === 'sql' || name === 'html' || name === 'css' ? name.toUpperCase() : name.charAt(0).toUpperCase() + name.slice(1));
        }
    });

    // 2. Extract Core Skills
    KEYWORD_DICTIONARY.skills.forEach(skill => {
        const regex = new RegExp(`\\b${skill}\\b`, 'gi');
        if (regex.test(lowercaseResume)) {
            let displayName = skill;
            if (displayName === 'aws') displayName = 'AWS';
            if (displayName === 'ci/cd') displayName = 'CI/CD';
            if (displayName === 'rest api') displayName = 'REST API';
            extractedSkills.add(displayName.charAt(0).toUpperCase() + displayName.slice(1));
        }
    });

    // 3. Extract Frameworks & Databases
    KEYWORD_DICTIONARY.frameworksAndDatabases.forEach(fd => {
        const regex = new RegExp(`\\b${fd}\\b`, 'gi');
        if (regex.test(lowercaseResume)) {
            let displayName = fd.replace('\\.', '.');
            if (displayName === 'nodejs' || displayName === 'node.js') displayName = 'Node.js';
            if (displayName === 'nextjs' || displayName === 'next.js') displayName = 'Next.js';
            
            extractedFrameworksAndDatabases.add(displayName.charAt(0).toUpperCase() + displayName.slice(1));
        }
    });

    // 4. Extract Project Domains
    KEYWORD_DICTIONARY.projectDomains.forEach(domain => {
        const regex = new RegExp(`\\b${domain}\\b`, 'gi');
        if (regex.test(lowercaseResume)) {
            const formattedDomain = domain.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
            extractedDomains.add(formattedDomain);
        }
    });

    return {
        languages: Array.from(extractedLanguages),
        skills: Array.from(extractedSkills),
        frameworks_and_databases: Array.from(extractedFrameworksAndDatabases),
        projects_domains: Array.from(extractedDomains)
    };
}

/**
 * Groups related topics and generates optimized Google Search queries for job hunting
 */
function groupKeywordsAndGenerateSearches(keywords) {
    const suggestedRoles = [];
    
    const allExtracted = new Set([
        ...keywords.languages,
        ...keywords.skills,
        ...keywords.frameworks_and_databases,
        ...keywords.projects_domains
    ].map(k => k.toLowerCase()));

    // Define rules for common engineering roles and associated search term queries
    const roleDefinitions = [
        {
            role: "Full Stack Developer",
            indicators: ['react', 'next.js', 'nextjs', 'vue', 'angular', 'node.js', 'nodejs', 'express', 'fastapi', 'django', 'mongodb', 'postgresql', 'mysql', 'sql'],
            requiredCount: 3,
            searchTemplates: [
                "Full Stack Developer {tech1} {tech2} jobs",
                "Software Engineer Full Stack {tech1} {tech2}"
            ]
        },
        {
            role: "Frontend Developer",
            indicators: ['react', 'next.js', 'nextjs', 'vue', 'angular', 'javascript', 'typescript', 'tailwind', 'html', 'css'],
            requiredCount: 2,
            searchTemplates: [
                "Frontend Engineer {tech1} {tech2} jobs",
                "React Developer {tech1} jobs",
                "Frontend Developer {tech1} {tech2}"
            ]
        },
        {
            role: "Backend Developer",
            indicators: ['node.js', 'nodejs', 'express', 'fastapi', 'django', 'python', 'java', 'golang', 'rust', 'ruby', 'postgresql', 'mysql', 'mongodb', 'redis', 'rest api', 'graphql', 'microservices'],
            requiredCount: 2,
            searchTemplates: [
                "Backend Engineer {tech1} {tech2} jobs",
                "Node.js Backend Developer {tech1} jobs",
                "Backend Developer {tech1} {tech2}"
            ]
        },
        {
            role: "DevOps / Cloud Engineer",
            indicators: ['docker', 'kubernetes', 'jenkins', 'aws', 'linux', 'devops', 'ci/cd', 'pipeline'],
            requiredCount: 2,
            searchTemplates: [
                "DevOps Engineer {tech1} {tech2} jobs",
                "Cloud Engineer AWS {tech1} jobs",
                "Site Reliability Engineer SRE {tech1}"
            ]
        },
        {
            role: "Data / Automation Engineer",
            indicators: ['python', 'machine learning', 'sql', 'postgresql', 'mongodb', 'automation', 'web scraping', 'data visualization'],
            requiredCount: 2,
            searchTemplates: [
                "Data Engineer {tech1} {tech2} jobs",
                "Automation Engineer {tech1} {tech2}",
                "Python Developer web scraping"
            ]
        }
    ];

    // Evaluate each role rule
    roleDefinitions.forEach(def => {
        const matchingTopics = [];
        def.indicators.forEach(indicator => {
            const found = [
                ...keywords.languages,
                ...keywords.skills,
                ...keywords.frameworks_and_databases,
                ...keywords.projects_domains
            ].find(k => k.toLowerCase() === indicator.toLowerCase() || 
                        (indicator === 'node.js' && k.toLowerCase() === 'nodejs') ||
                        (indicator === 'next.js' && k.toLowerCase() === 'nextjs')
            );
            if (found) {
                matchingTopics.push(found);
            }
        });

        const uniqueMatches = Array.from(new Set(matchingTopics));

        if (uniqueMatches.length >= def.requiredCount) {
            const tech1 = uniqueMatches[0] || "";
            const tech2 = uniqueMatches[1] || "";
            const tech3 = uniqueMatches[2] || "";

            const google_search_queries = def.searchTemplates.map(template => {
                let query = template
                    .replace('{tech1}', tech1)
                    .replace('{tech2}', tech2)
                    .replace('{tech3}', tech3);
                
                // Clean spaces and deduplicate consecutive words
                const words = query.replace(/\s+/g, ' ').trim().split(' ');
                const uniqueWords = [];
                words.forEach(w => {
                    if (uniqueWords.length === 0 || uniqueWords[uniqueWords.length - 1].toLowerCase() !== w.toLowerCase()) {
                        uniqueWords.push(w);
                    }
                });
                return uniqueWords.join(' ');
            });

            suggestedRoles.push({
                role: def.role,
                related_topics: uniqueMatches,
                google_search_queries: google_search_queries
            });
        }
    });

    // Fallback if no specific role definitions matched
    if (suggestedRoles.length === 0 && allExtracted.size > 0) {
        const topics = Array.from(new Set([
            ...keywords.languages,
            ...keywords.skills,
            ...keywords.frameworks_and_databases
        ])).slice(0, 3);
        
        suggestedRoles.push({
            role: "Software Developer",
            related_topics: topics,
            google_search_queries: [
                `Software Engineer ${topics.join(' ')} jobs`,
                `Developer ${topics.join(' ')}`
            ]
        });
    }

    return suggestedRoles;
}

// File Dialog Target Configuration
const config = {
    type: 'open-file',
    ext: ['.pdf'] 
};

// Check for command-line arguments first
const argPath = process.argv[2];

if (argPath) {
    const filePath = argPath.trim();
    if (!fs.existsSync(filePath)) {
        console.error(`Error: File not found at "${filePath}"`);
        process.exit(1);
    }
    processPdf(filePath);
} else {
    console.log("Opening your system File Manager... Please select your resume PDF.");
    // Trigger Native OS Explorer Window
    fileDialog(config)
        .then(dir => {
            if (!dir || dir.length === 0) {
                console.log("Operation cancelled. No file selected.");
                return;
            }

            const filePath = dir[0].trim();
            processPdf(filePath);
        })
        .catch(err => {
            console.log("File manager window closed or timed out:", err.message || err);
        });
}

function processPdf(filePath) {
    console.log(`\nSelected File: ${filePath}`);
    console.log('Reading and extracting text from your PDF file layers...');

    try {
        const dataBuffer = fs.readFileSync(filePath);

        // Supports both legacy pdf-parse (function) and new mehmet-kozan pdf-parse (class/module)
        let parsePromise;
        if (typeof pdf === 'function') {
            parsePromise = pdf(dataBuffer).then(res => res.text);
        } else if (pdf.PDFParse) {
            const parser = new pdf.PDFParse({ data: dataBuffer });
            parsePromise = parser.getText().then(res => res.text);
        } else {
            console.error("Error: pdf-parse package exported structure is unrecognized.");
            return;
        }

        parsePromise.then(function(extractedText) {
            const keywordsObject = extractKeywords(extractedText);
            const searchRoles = groupKeywordsAndGenerateSearches(keywordsObject);

            const resultPayload = {
                extracted_keywords: keywordsObject,
                suggested_roles_and_searches: searchRoles
            };
            
            console.log("\n--- EXTRACTED RESUME PROFILE & SEARCH SUGGESTIONS (JSON) ---");
            console.log(JSON.stringify(resultPayload, null, 2));

            // Write the two separate JSON files
            const roleNames = searchRoles.map(item => item.role);
            fs.writeFileSync('roles.json', JSON.stringify(roleNames, null, 2));
            fs.writeFileSync('resume_profile.json', JSON.stringify(keywordsObject, null, 2));
            
            console.log("\nSuccessfully generated separate JSON files:");
            console.log("- roles.json");
            console.log("- resume_profile.json");
            
        }).catch(err => {
            console.error("Error reading text streams inside the selected PDF:", err.message);
        });
    } catch (err) {
        console.error("Error reading file:", err.message);
    }
}
