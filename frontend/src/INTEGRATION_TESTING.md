# Phase 4: Frontend Integration Testing Guide

## Integration Complete ✅

This document provides testing steps for the complete backend-frontend integration.

## Prerequisites

- Backend running: `cd backend && source .venv/bin/activate && uvicorn app.main:app --reload`
- Frontend running: `npm run dev`
- Database seeded with test data (optional, will fallback to mock)

## Test 1: Verify API Client Setup

### Browser Console Test

```javascript
// In browser console (F12)
import { getPortfolio } from "/src/api/index.js";

// Should return portfolio data
getPortfolio()
  .then((res) => console.log("Success:", res.data))
  .catch((err) => console.error("Error:", err.message));
```

**Expected Result**:

- If backend has data: Full portfolio response with personal_info, projects, skills, achievements
- If backend empty: Mock data automatically used (fallback)
- Error message: Standardized format with `message` and `details` fields

---

## Test 2: Verify Adapter Transformation

```javascript
// In browser console
import { adaptPortfolioResponse } from "/src/utils/portfolioAdapter.js";

// Test adapter with mock backend response
const mockBackendData = {
  personal_info: {
    name: "Test",
    tagline: "Test tagline",
    hero_title: "Test",
    hero_description: "Test",
    email: "test@test.com",
    github: "https://github.com",
    linkedin: "https://linkedin.com",
    location: "India",
    resume_url: "https://example.com",
    status: "OPEN_TO_WORK",
  },
  projects: [],
  skills: [],
  achievements: [],
};

const adapted = adaptPortfolioResponse(mockBackendData);
console.log("Adapted:", adapted);
```

**Expected Result**:

- `personalInfo` (camelCase) instead of `personal_info`
- `projectsData` array with transformed structure
- `skillsData.categories` nested structure
- `metrics` computed from data
- `aboutData` from mock

---

## Test 3: Contact Form Submission

### Manual Test

1. Open http://localhost:5173
2. Scroll to "INITIATE_CONTACT" section
3. Fill in form:
   - Name: "Test User"
   - Email: "test@example.com"
   - Subject: "Test Subject"
   - Message: "Test message"
4. Click "SEND"

**Expected Results**:

- ✅ Success message appears (if backend running)
- ✅ Form clears after submission
- ✅ Message saved in database
- ✅ Error message if backend unavailable (graceful fallback)

### Verify in Backend

```bash
# Check if contact was saved
curl http://localhost:8000/contacts | python -m json.tool
```

---

## Test 4: Error Handling

### Test 1: Backend Offline

1. Stop backend server (Ctrl+C)
2. Refresh frontend (F5)
3. Observe:
   - ✅ Loading spinner appears
   - ✅ Falls back to mock data after timeout
   - ✅ No red error screen (graceful)
   - ✅ Portfolio renders with mock data

### Test 2: API Error

1. Start backend
2. Open browser console
3. Test invalid endpoint:

```javascript
import { apiClient } from "/src/api/client.js";

apiClient
  .get("/invalid-endpoint")
  .catch((err) => console.log("Error:", err.message, err.status));
```

**Expected**:

- Standardized error format: `{message, status, details}`

### Test 3: Form Validation Error

1. Try to submit contact form with invalid email
2. Observe:
   - ✅ Browser validation message
   - ✅ Form not submitted

---

## Test 5: Development Logging

Check browser console for:

- `[API] GET /portfolio` - Request logging
- `[API] Response 200 from /portfolio` - Response logging
- `✓ Portfolio loaded from API` - Success message

### Toggle Development Mode

```javascript
// Check if in dev mode
console.log(import.meta.env.DEV); // Should be true in npm run dev
```

---

## Test 6: Loading States

1. Add artificial delay to test loading:

```javascript
// In browser console, modify API client
import { apiClient } from "/src/api/client.js";

// Add delay to responses
const original = apiClient.interceptors.response;
apiClient.interceptors.response.handlers[0].fulfilled = (res) => {
  return new Promise((resolve) => setTimeout(() => resolve(res), 3000));
};
```

2. Refresh page
3. Observe: Loading spinner displays for 3 seconds

---

## Test 7: Error Boundary

Force an error:

```javascript
// In browser console
throw new Error("Test error boundary");
```

**Expected**:

- ✅ Error boundary catches error
- ✅ Error details shown
- ✅ "Try Again" button available
- ✅ App doesn't crash

---

## Test 8: Network Tab Verification

Open Chrome DevTools → Network tab:

1. Refresh page
2. Look for requests:
   - ✅ `portfolio` - GET request to /api/portfolio
   - ✅ CORS headers in response (Access-Control-Allow-Origin)
   - ✅ Response body contains portfolio data

---

## Troubleshooting

### Issue: "Profile not found" error

**Cause**: Database is empty
**Solution**:

- Seed database with test data, OR
- Mock data will be used automatically

### Issue: CORS error in console

**Cause**: CORS not configured
**Solution**:

- Verify backend has CORSMiddleware (Phase 1)
- Check allowed origins include localhost:5173

### Issue: API functions not found

**Cause**: Import path incorrect
**Solution**:

```javascript
// Correct
import { getPortfolio } from "@/api";

// Wrong
import { getPortfolio } from "@/api/portfolio";
```

### Issue: Form submission fails

**Cause**: Backend `/contacts` endpoint not working
**Solution**:

- Verify backend is running
- Check API response format
- See backend test: `pytest tests/test_contact.py`

---

## Performance Testing

### Measure Load Time

```javascript
// In browser console
performance.mark("start");
// Refresh page
setTimeout(() => {
  const duration =
    performance.now() - performance.getEntriesByName("start")[0].startTime;
  console.log("Page load:", duration, "ms");
}, 1000);
```

**Expected**: < 2 seconds with real API, < 3 seconds with mock fallback

---

## Success Criteria

- ✅ Portfolio loads data from real API when backend available
- ✅ Falls back to mock data gracefully when backend unavailable
- ✅ Contact form submits to backend successfully
- ✅ All errors handled with user-friendly messages
- ✅ Loading states show spinners
- ✅ CORS headers properly configured
- ✅ Error boundary catches component errors
- ✅ No linting errors
- ✅ All 76 backend tests passing
- ✅ No console errors (except intentional tests)

---

## Next Steps

- Deploy frontend to production environment
- Configure production API endpoint in `.env.production`
- Set up monitoring for API errors
- Implement caching strategy for portfolios
