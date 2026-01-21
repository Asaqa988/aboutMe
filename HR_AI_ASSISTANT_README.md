# HR AI Assistant MVP

A zero-hallucination AI assistant for HR teams that answers questions about uploaded resumes with high reliability. The system uses OpenAI GPT-4 for query interpretation only - all answers are derived exclusively from structured data stored in MongoDB.

## Key Features

- **Zero Hallucinations**: LLM converts questions to queries; never generates answers
- **Deterministic**: Same data + same question = same answer
- **Transparent**: Every response includes evidence of matched fields
- **Graceful Degradation**: Missing data returns "Not enough data" with specifics

## Architecture

### Tech Stack
- **Backend**: Node.js + Express
- **Database**: MongoDB with Mongoose
- **AI**: OpenAI GPT-4 (for query interpretation and field extraction only)
- **PDF Processing**: pdf-parse library
- **Validation**: Joi

### System Flow

1. **Upload Flow**: PDF → Text Extraction → LLM Field Extraction → Validation → MongoDB
2. **Query Flow**: Natural Language → LLM Query Interpreter → QuerySpec → MongoDB Query → Structured Response

## Installation

### Prerequisites

- Node.js 18+ 
- MongoDB 4.4+
- OpenAI API key

### Setup Steps

1. **Clone the repository**
   ```bash
   cd aboutMe
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and set:
   - `OPENAI_API_KEY`: Your OpenAI API key
   - `MONGODB_URI`: Your MongoDB connection string
   - Other optional settings

4. **Start MongoDB** (if running locally)
   ```bash
   mongod
   ```

5. **Start the server**
   ```bash
   npm start
   ```
   
   For development with auto-reload:
   ```bash
   npm run dev
   ```

The server will start on `http://localhost:3000`

## API Endpoints

### Health Check
```bash
GET /health
```

### Upload CV
```bash
POST /api/upload
Content-Type: multipart/form-data

file: [PDF file]
```

**Example with curl:**
```bash
curl -X POST http://localhost:3000/api/upload \
  -F "file=@resume.pdf"
```

**Response:**
```json
{
  "success": true,
  "data": {
    "uploadId": "...",
    "candidateId": "...",
    "parseStatus": "success",
    "candidate": {
      "fullName": "John Doe",
      "email": "john@example.com",
      "yearsOfExperience": 7,
      "primaryRole": "Software Engineer",
      "skills": ["JavaScript", "React", "Node.js"],
      "languages": ["English", "Arabic"],
      "certifications": ["AWS Solutions Architect"],
      "location": "Amman, Jordan"
    },
    "fieldsExtracted": [...],
    "fieldsMissing": [...]
  }
}
```

### Query Candidates
```bash
POST /api/query
Content-Type: application/json

{
  "question": "Find candidates with more than 5 years experience who know React"
}
```

**Example with curl:**
```bash
curl -X POST http://localhost:3000/api/query \
  -H "Content-Type: application/json" \
  -d '{"question": "How many candidates do we have?"}'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "answer": "Found 3 candidates with more than 5 years experience who know React.",
    "queryType": "list",
    "totalCount": 3,
    "candidates": [...],
    "querySpec": {...}
  }
}
```

### Get Query Schema
```bash
GET /api/query/schema
```

Returns available fields, operators, and field coverage statistics.

### Get System Statistics
```bash
GET /api/stats
```

Returns overall system statistics including parse success rates and field coverage.

## Query Examples

### Count Queries
- "How many resumes do we have?"
- "How many candidates?"

### Filter by Experience
- "Find candidates with more than 5 years experience"
- "Show me developers with 3-7 years experience"

### Filter by Role
- "List all QA engineers"
- "Find software developers"

### Filter by Skills
- "Who knows React?"
- "Find candidates with Selenium and Java"

### Combined Filters
- "Show me senior developers in Amman who speak Arabic and have AWS certification"
- "Find QA engineers with 5+ years who know Cypress"

### Aggregation
- "How many candidates per role?"
- "Group candidates by location"

## Data Model

### Candidate Schema
```javascript
{
  fullName: String (required),
  email: String (required, unique),
  phone: String,
  yearsOfExperience: Number (0-50),
  primaryRole: String,
  skills: [String],
  languages: [String],
  certifications: [String],
  location: String,
  uploadedAt: Date
}
```

### Upload Schema
```javascript
{
  candidateId: ObjectId,
  originalFileName: String,
  parseStatus: 'pending' | 'processing' | 'success' | 'partial' | 'failed',
  fieldsExtracted: [String],
  fieldsMissing: [String],
  parseErrors: [String]
}
```

## Supported Query Fields

- `yearsOfExperience`: Number (operators: eq, gt, gte, lt, lte, between)
- `primaryRole`: String (operators: eq, contains, in)
- `skills`: Array (operators: contains, containsAll, containsAny)
- `languages`: Array (operators: contains, containsAll, containsAny)
- `certifications`: Array (operators: contains, containsAny)
- `location`: String (operators: eq, contains, in)

## Error Handling

The API returns structured error responses:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message",
    "details": ["Specific error details"]
  }
}
```

### Common Error Codes
- `VALIDATION_ERROR`: Invalid input data
- `PARSE_FAILED`: PDF parsing failed
- `UNSUPPORTED_QUERY`: Query asks for unavailable fields
- `RATE_LIMIT_EXCEEDED`: Too many requests
- `DUPLICATE_ERROR`: Candidate with same email exists

## Rate Limiting

- **General API**: 100 requests per 15 minutes per IP
- **Upload API**: 5 uploads per minute per IP

## Security Features

- Input validation and sanitization
- MongoDB injection prevention
- File type validation (PDF only)
- File size limits (10MB default)
- Rate limiting
- Helmet.js security headers
- CORS enabled

## Environment Variables

```bash
# Server
PORT=3000
NODE_ENV=development

# Database
MONGODB_URI=mongodb://localhost:27017/hr-ai-assistant

# OpenAI
OPENAI_API_KEY=your_api_key_here
OPENAI_MODEL=gpt-4

# Upload
MAX_FILE_SIZE=10485760
UPLOAD_DIR=./uploads

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

## Project Structure

```
aboutMe/
├── src/
│   ├── config/          # Configuration files
│   ├── controllers/     # Request handlers
│   ├── models/          # MongoDB schemas
│   ├── services/        # Business logic
│   ├── validators/      # Input validation
│   ├── prompts/         # LLM prompts
│   ├── middleware/      # Express middleware
│   ├── routes/          # API routes
│   ├── utils/           # Helper functions
│   └── app.js           # Main application
├── uploads/             # Uploaded files (gitignored)
├── .env                 # Environment variables (gitignored)
├── .env.example         # Example environment file
├── package.json         # Dependencies
└── README.md            # This file
```

## Testing

The system can be tested using the provided test dataset or by uploading actual CVs.

**Test with curl:**
```bash
# Upload a CV
curl -X POST http://localhost:3000/api/upload \
  -F "file=@test-resume.pdf"

# Query candidates
curl -X POST http://localhost:3000/api/query \
  -H "Content-Type: application/json" \
  -d '{"question": "How many candidates?"}'

# Get statistics
curl http://localhost:3000/api/stats
```

## Troubleshooting

### MongoDB Connection Issues
- Ensure MongoDB is running: `mongod`
- Check connection string in `.env`
- Verify network access to MongoDB

### OpenAI API Issues
- Verify API key in `.env`
- Check API quota and billing
- Ensure internet connectivity

### PDF Parsing Issues
- Ensure PDF is text-based (not scanned images)
- Check file size (must be under MAX_FILE_SIZE)
- Verify PDF is not corrupted

### Upload Directory Issues
- Ensure write permissions for upload directory
- Directory will be created automatically if it doesn't exist

## Performance Considerations

- PDF text extraction is limited to 20,000 characters (~5000 tokens)
- Database indexes are created for common query fields
- Rate limiting prevents API abuse
- LLM calls use temperature=0 for deterministic outputs

## Future Enhancements

- OCR support for scanned PDFs
- Batch upload processing
- Advanced analytics dashboard
- Export functionality
- User authentication
- Multi-language support
- Resume ranking algorithms

## License

MIT

## Author

ABEDALRAHEEM ALSAQQA

## Support

For issues or questions, please open an issue in the repository.
