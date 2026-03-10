# Smart Document Search Engine using TF-IDF

This application is a document search engine that uses the TF-IDF (Term Frequency-Inverse Document Frequency) algorithm and Cosine Similarity to rank documents based on a user's search query.

## Features
- **Multi-format Support**: Upload PDF, Word (.docx), and Text (.txt) files.
- **Text Extraction**: Automatically extracts text from uploaded documents.
- **Natural Language Processing**: Tokenization and stopword removal for better accuracy.
- **TF-IDF Engine**: Custom implementation of the TF-IDF algorithm for document ranking.
- **Responsive UI**: Modern interface built with React and Tailwind CSS.

## How it Works
1. **Upload**: When you upload documents, the server extracts the raw text.
2. **Indexing**: The text is preprocessed (tokenized, lowercased, and common "stopwords" are removed).
3. **Search**: When you enter a query, the system:
   - Preprocesses the query.
   - Calculates the TF-IDF vector for the query.
   - Calculates the TF-IDF vector for every document in the system.
   - Computes the Cosine Similarity between the query and each document.
   - Returns the top 5 most relevant documents.

## Running the Project
1. **Install Dependencies**:
   ```bash
   npm install
   ```
2. **Start the Development Server**:
   ```bash
   npm run dev
   ```
3. **Access the App**:
   Open your browser and navigate to the provided URL (usually port 3000).

## Project Structure
- `server.ts`: The Express backend handling file processing and TF-IDF logic.
- `src/App.tsx`: The React frontend for the user interface.
- `documents/`: Directory where uploaded files are stored.
- `package.json`: Project configuration and dependencies.
