# Phase 3: Backend Schema Documentation

## Backend API Response Structure

### `/api/portfolio` Response

```python
{
  "personal_info": {
    "id": 1,
    "name": "Aman Kumar",
    "tagline": "...",
    "hero_title": "...",
    "hero_description": "...",
    "email": "...",
    "github": "...",
    "linkedin": "...",
    "location": "...",
    "resume_url": "...",
    "status": "OPEN_TO_WORK"
  },
  "projects": [
    {
      "id": 1,
      "title": "Project Name",
      "code_name": "...",
      "description": "...",
      "github_url": "...",
      "live_url": "...",
      "image_url": "...",
      "status": "DEPLOYED",
      "featured": true,
      "display_order": 0,
      "technologies": [
        {
          "id": 1,
          "name": "React",
          "display_order": 0
        }
      ],
      "highlights": [
        {
          "id": 1,
          "text": "Responsive design",
          "display_order": 0
        }
      ]
    }
  ],
  "skills": [
    {
      "id": 1,
      "name": "LANGUAGES",
      "display_order": 0,
      "skills": [
        {
          "id": 1,
          "name": "Python",
          "icon": null,
          "proficiency": 85
        }
      ]
    }
  ],
  "achievements": [
    {
      "id": 1,
      "title": "Achievement Title",
      "description": "...",
      "issuer": "...",
      "achievement_date": "2024-01-01",
      "image_url": "...",
      "featured": true,
      "display_order": 0
    }
  ]
}
```

## Schema Field Mappings

### PersonalInfoResponse Fields

- id, name, tagline, hero_title, hero_description
- email, github, linkedin, location, resume_url, status
- created_at, updated_at

### ProjectResponse Fields

- id, title, code_name, description
- github_url, live_url, image_url, status
- featured, display_order
- technologies[], highlights[]

### SkillCategoryResponse Fields

- id, name, display_order
- skills[] (list of SkillResponse)

### SkillResponse Fields

- id, name, icon, proficiency

### AchievementResponse Fields

- id, title, description, issuer
- achievement_date, image_url, featured, display_order

## Frontend Expected Format

```javascript
{
  personalInfo: { /* PersonalInfoResponse with camelCase */ },
  projectsData: [ /* ProjectResponse[] with camelCase */ ],
  skillsData: {
    categories: [ /* Nested structure */ ]
  },
  achievementsData: [ /* AchievementResponse[] with camelCase */ ],
  metrics: [ /* Computed values */ ],
  aboutData: { /* Static content */ }
}
```

## Adapter Conversion

The `portfolioAdapter.js` handles:

1. snake_case → camelCase conversion
2. Nested skills structure
3. Fallback to mock data
4. Computed metrics from real data
5. Static aboutData

## Testing the Schema

```bash
# 1. Seed database with test data
curl -X POST http://localhost:8000/personal-info \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test",
    "tagline": "Test tagline",
    ...
  }'

# 2. Fetch portfolio
curl http://localhost:8000/api/portfolio | python -m json.tool

# 3. Test in frontend
npm run dev
# Open browser console
import { getPortfolio } from '/src/api/index.js'
getPortfolio().then(res => console.log(res.data))
```

## Notes

- All endpoints return standardized error format: `{error, details}`
- Endpoints use snake_case (Python convention)
- Frontend expects camelCase (JavaScript convention)
- Adapter handles conversion and fallback to mock data
- Database must be seeded for real data to appear
