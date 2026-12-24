# Frontend API Client

Centralized API client layer for all backend communication.

## Structure

```
frontend/src/api/
├── client.js      # Axios instance with interceptors
├── portfolio.js   # Portfolio-specific endpoints
└── index.js       # Central exports
```

## Files

### `client.js` - Base Axios Client

Configures the HTTP client with:
- **Base URL**: Reads from `VITE_BACKEND_URL` environment variable (default: `http://localhost:8000/api`)
- **Request Interceptors**: 
  - Adds auth token from localStorage
  - Logs requests in development mode
- **Response Interceptors**:
  - Logs responses in development mode
  - Standardizes error format
  - Handles 401 Unauthorized globally
  - Returns consistent error object: `{status, message, details}`

**Usage**:
```javascript
import apiClient from '@/api/client';

// Direct use (uncommon)
apiClient.get('/portfolio')
```

### `portfolio.js` - API Functions

Exports all portfolio-related API functions with consistent naming:

**Portfolio Data**:
- `getPortfolio()` - Complete portfolio (all sections)

**Projects**:
- `getProjects()` - All projects
- `getProjectById(id)` - Single project
- `getFeaturedProjects()` - Featured only
- `createProject(data)` - Create new project

**Skills**:
- `getSkills()` - All skills
- `getSkillsByCategory(categoryId)` - Filtered by category
- `getSkillCategories()` - All categories

**Achievements**:
- `getAchievements()` - All achievements
- `getFeaturedAchievements()` - Featured only

**Certificates**:
- `getCertificates()` - All certificates
- `getFeaturedCertificates()` - Featured only

**Experience & Education**:
- `getExperience()` - Work experience
- `getEducation()` - Education entries

**Personal Info**:
- `getPersonalInfo()` - Profile data
- `updatePersonalInfo(data)` - Update profile

**Social Links**:
- `getSocialLinks()` - All social links
- `getFeaturedSocialLinks()` - Featured only

**Contact**:
- `getContacts()` - All contact messages
- `createContact(data)` - Submit contact form

**Files**:
- `uploadFile(file)` - Upload file (returns URL)

### `index.js` - Central Export

Exports all API functions for convenient importing:
```javascript
import { getPortfolio, createContact } from '@/api';
```

## Usage Examples

### In Components

```javascript
import { getPortfolio, createContact } from '@/api';
import { useEffect, useState } from 'react';

function Portfolio() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data: portfolioData } = await getPortfolio();
        setData(portfolioData);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;
  
  return <div>{/* Render data */}</div>;
}
```

### Form Submission

```javascript
async function handleSubmit(formData) {
  try {
    const response = await createContact({
      name: formData.name,
      email: formData.email,
      subject: formData.subject,
      message: formData.message,
    });
    console.log('Message sent:', response.data);
  } catch (error) {
    console.error('Failed to send message:', error.message);
    // Show error to user
  }
}
```

### File Upload

```javascript
async function handleFileUpload(file) {
  try {
    const { data } = await uploadFile(file);
    console.log('File URL:', data.url);
    return data.url;
  } catch (error) {
    console.error('Upload failed:', error.message);
  }
}
```

## Error Handling

All API errors are normalized to:
```javascript
{
  status: 400,  // HTTP status code
  message: "Validation failed",  // Error message
  details: {...},  // Optional detailed error info
  originalError: Error  // Original fetch/response error
}
```

## Environment Configuration

### Development
Set `VITE_BACKEND_URL` in `.env.development`:
```
VITE_BACKEND_URL=http://localhost:8000
```

### Production
Set `VITE_BACKEND_URL` in `.env.production`:
```
VITE_BACKEND_URL=https://api.example.com
```

## Interceptors

### Request Interceptor
- Adds `Authorization: Bearer <token>` if token exists in localStorage
- Logs requests in development (`import.meta.env.DEV`)

### Response Interceptor
- Logs responses in development
- Normalizes error format
- Handles 401 (Unauthorized) by:
  - Removing auth token from localStorage
  - Redirecting to `/login`

## Testing

To test API client locally:

```javascript
// In browser console
import { getPortfolio } from '/src/api/portfolio.js'

getPortfolio()
  .then(res => console.log(res.data))
  .catch(err => console.error(err))
```

## Best Practices

1. **Always use named imports**: 
   ```javascript
   import { getPortfolio, createContact } from '@/api';
   ```

2. **Handle errors in catch blocks**:
   ```javascript
   try {
     const { data } = await getPortfolio();
   } catch (error) {
     console.error(error.message);
   }
   ```

3. **Add loading/error states**:
   ```javascript
   const [loading, setLoading] = useState(false);
   const [error, setError] = useState(null);
   ```

4. **Use destructuring for response data**:
   ```javascript
   const { data } = await getPortfolio();  // ✓ Good
   const data = await getPortfolio();      // ✗ Gets full response object
   ```

## Extending the Client

To add new endpoints:

1. Add function to `frontend/src/api/portfolio.js`:
   ```javascript
   export const getNewEndpoint = (params) => 
     apiClient.get('/new-endpoint', { params });
   ```

2. Export from `frontend/src/api/index.js`:
   ```javascript
   export { getNewEndpoint } from './portfolio';
   ```

3. Use in components:
   ```javascript
   import { getNewEndpoint } from '@/api';
   ```
