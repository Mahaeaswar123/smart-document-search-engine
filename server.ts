import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { PDFParse } from 'pdf-parse';
import mammoth from 'mammoth';
import { createServer as createViteServer } from 'vite';
import natural from 'natural';
import cors from 'cors';

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// Ensure documents directory exists
const uploadDir = path.join(process.cwd(), 'documents');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'documents/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  },
});

const upload = multer({ 
  storage,
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB
});

// TF-IDF state
interface DocumentData {
  id: string;
  name: string;
  originalName: string;
  text: string;
  tokens: string[];
}

let documents: DocumentData[] = [];
const tokenizer = new natural.WordTokenizer();
const stopwords = natural.stopwords;

/**
 * Preprocessing function:
 * 1. Tokenizes the text into individual words.
 * 2. Converts all tokens to lowercase.
 * 3. Filters out stopwords (common words like 'the', 'is', etc.).
 * 4. Removes short tokens (length <= 1).
 */
function preprocess(text: string): string[] {
  const tokens = tokenizer.tokenize(text.toLowerCase()) || [];
  return tokens.filter(token => !stopwords.includes(token) && token.length > 1);
}

// Extract text from different file types
async function extractText(filePath: string, mimeType: string): Promise<string> {
  const buffer = fs.readFileSync(filePath);
  
  if (mimeType === 'application/pdf') {
    const parser = new PDFParse({ data: buffer });
    const data = await parser.getText();
    await parser.destroy();
    return data.text;
  } else if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  } else {
    // Assume text/plain
    return buffer.toString('utf-8');
  }
}

/**
 * TF-IDF Calculation and Cosine Similarity Ranking:
 * 1. Collects all unique terms from the query and all documents.
 * 2. Calculates Inverse Document Frequency (IDF) for each term.
 * 3. Constructs a TF-IDF vector for the query.
 * 4. Constructs a TF-IDF vector for each document.
 * 5. Computes the Cosine Similarity between the query vector and each document vector.
 * 6. Returns the top 5 documents sorted by similarity score.
 */
function calculateSimilarity(query: string, docs: DocumentData[]) {
  const queryTokens = preprocess(query);
  if (queryTokens.length === 0) return [];

  // 1. Get all unique terms across all docs and query
  const allTerms = new Set<string>();
  docs.forEach(doc => doc.tokens.forEach(t => allTerms.add(t)));
  queryTokens.forEach(t => allTerms.add(t));
  const termList = Array.from(allTerms);

  // 2. Calculate IDF
  const idf: Record<string, number> = {};
  const numDocs = docs.length;
  termList.forEach(term => {
    const docsWithTerm = docs.filter(doc => doc.tokens.includes(term)).length;
    // Using log(N / (df + 1)) to avoid division by zero and smooth
    idf[term] = Math.log(numDocs / (docsWithTerm + 1)) + 1;
  });

  // 3. Calculate Query Vector (TF-IDF)
  const queryVector: number[] = termList.map(term => {
    const tf = queryTokens.filter(t => t === term).length / queryTokens.length;
    return tf * idf[term];
  });

  // 4. Calculate Doc Vectors and Cosine Similarity
  const results = docs.map(doc => {
    const docVector: number[] = termList.map(term => {
      const tf = doc.tokens.filter(t => t === term).length / doc.tokens.length;
      return tf * idf[term];
    });

    // Cosine Similarity: (A . B) / (||A|| * ||B||)
    let dotProduct = 0;
    let queryMag = 0;
    let docMag = 0;

    for (let i = 0; i < termList.length; i++) {
      dotProduct += queryVector[i] * docVector[i];
      queryMag += queryVector[i] * queryVector[i];
      docMag += docVector[i] * docVector[i];
    }

    const similarity = (queryMag === 0 || docMag === 0) ? 0 : dotProduct / (Math.sqrt(queryMag) * Math.sqrt(docMag));

    return {
      id: doc.id,
      name: doc.originalName,
      fileName: doc.name,
      score: similarity,
    };
  });

  // Sort and return top 5
  return results
    .filter(r => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
}

// API Routes
app.post('/api/upload', upload.array('files'), async (req, res) => {
  try {
    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    const newDocs: DocumentData[] = [];
    for (const file of files) {
      const text = await extractText(file.path, file.mimetype);
      const tokens = preprocess(text);
      
      const docData: DocumentData = {
        id: file.filename,
        name: file.filename,
        originalName: file.originalname,
        text,
        tokens,
      };
      newDocs.push(docData);
    }

    documents = [...documents, ...newDocs];
    res.json({ message: 'Files uploaded and processed successfully', count: files.length });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Failed to process documents' });
  }
});

app.get('/api/search', (req, res) => {
  const query = req.query.q as string;
  if (!query) {
    return res.status(400).json({ error: 'Query is required' });
  }

  const results = calculateSimilarity(query, documents);
  res.json(results);
});

app.get('/api/documents', (req, res) => {
  res.json(documents.map(d => ({
    id: d.id,
    name: d.originalName,
    fileName: d.name
  })));
});

app.delete('/api/documents/:id', (req, res) => {
  const { id } = req.params;
  const docIndex = documents.findIndex(d => d.id === id);
  
  if (docIndex === -1) {
    return res.status(404).json({ error: 'Document not found' });
  }
  
  const doc = documents[docIndex];
  const filePath = path.join(uploadDir, doc.name);
  
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    documents.splice(docIndex, 1);
    res.json({ message: 'Document deleted successfully' });
  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({ error: 'Failed to delete document' });
  }
});

// Serve uploaded documents
app.use('/documents', express.static(uploadDir));

// Vite integration
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static('dist'));
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
