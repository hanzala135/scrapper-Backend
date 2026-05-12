# ScrapeKit — Backend Scraper API
Planning & Building Control Data Extractor

---

# 1. Project Overview

ScrapeKit is a **Node.js backend service** that scrapes planning and building control data from government websites and exposes the results through **REST APIs**.

The service currently supports two scrapers:

1. **NSW Planning Portal Scraper**
2. **Hounslow Building Control Scraper**

The system collects application information and returns structured JSON responses.

---

# 2. Tech Stack

| Layer | Technology |
|------|-------------|
| Runtime | Node.js |
| Framework | Express.js |
| HTTP Client | got |
| HTML Parser | cheerio |
| Session Cookies | tough-cookie |
| Logging | custom logger |
| Coordinate Conversion | proj4 |

---

# 3. Project Structure

```

scrapekit/
│
├── server.js                 # Express server entry point
├── package.json
│
└── src/
│
├── config/
│   └── index.js          # Scraper configuration
│
├── routes/
│   └── scrape.js         # API routes
│
├── scrapers/
│   ├── nswPlanning.js    # NSW planning portal scraper
│   └── hounslowBuilding.js # Hounslow building control scraper
│
└── utils/
├── logger.js         # Logging utility
└── httpClient.js     # got HTTP client wrapper

````

---

# 4. Installation

## Requirements

| Tool | Version |
|-----|--------|
| Node.js | 18+ |
| npm | 9+ |

---

## Install Dependencies

```bash
npm install
````

---

## Run Server

```bash
node server.js
```

or with nodemon

```bash
nodemon server.js
```

Server will run on:

```
http://localhost:5000
```

---
# 5. Create .env file

Create a .env file in the root directory and add the following:

PORT=5000

MONGO_URI=your_mongodb_connection_string

PROXY=http://username:password@host:port
# 6. API Endpoints

---

# Health Check

### Endpoint

```
GET /api/health
```

### Response

```json
{
  "status": "ok",
  "time": "2026-05-10T12:00:00.000Z"
}
```

---

# 6. Scraper APIs

# API Reference

Base URL:

```

[http://localhost:5000/api]

```

---

# 1. Health Check

| Method | Endpoint | Description |
|------|---------|-------------|
| GET | `/health` | Check if server is running |

### Full URL

```

[http://localhost:5000/api/health]

````

### Example Request

```bash
curl http://localhost:5000/api/health
````

### Response

```json
{
  "status": "ok",
  "time": "2026-05-10T12:00:00.000Z"
}
```

---

# 2. NSW Planning Scraper

| Method | Endpoint      | Description                                  |
| ------ | ------------- | -------------------------------------------- |
| GET    | `/scrape/nsw` | Scrape planning applications from NSW portal |

### Full URL

```
http://localhost:5000/api/scrape/nsw
```

### Example Request

```bash
curl http://localhost:5000/api/scrape/nsw
```

### Example Response

```json
{
  "task": "nsw",
  "count": 2,
  "data": [
    {
      "panNumber": "CDC-105160",
      "type": "Complying Development Certificate",
      "coordinates": {
        "longitude": 148.234,
        "latitude": -35.123
      }
    }
  ]
}
```

---

# 3. Hounslow Building Control Scraper

| Method | Endpoint           | Description                                        |
| ------ | ------------------ | -------------------------------------------------- |
| POST   | `/scrape/hounslow` | Scrape building control applications by date range |

### Full URL

```
http://localhost:5000/api/scrape/hounslow
```

---

## Request Body

Content-Type:

```
application/json
```

Example body:

```json
{
  "fromDate": "05/05/2026",
  "toDate": "10/05/2026"
}
```

---

## Example Request

```bash
curl -X POST http://localhost:5000/api/scrape/hounslow \
-H "Content-Type: application/json" \
-d '{
  "fromDate": "05/05/2026",
  "toDate": "10/05/2026"
}'
```

---

## Example Response

```json
{
  "task": "hounslow",
  "count": 1,
  "data": [
    {
      "buildingControlApplication": "IN/2026/0367/",
      "descriptionOfWork": "Extension to Create Additional Storey",
      "coordinates": {
        "easting": "519123",
        "northing": "177456",
        "raw": "Easting: 519123 Northing: 177456"
      },
      "sourceUrl": "https://planningandbuilding.hounslow.gov.uk/..."
    }
  ]
}
```

---

# 4. Get All Scrape History

Returns all scraper runs stored in the database.

| Method | Endpoint   | Description           |
| ------ | ---------- | --------------------- |
| GET    | `/history` | List all scraper runs |

### Full URL

```
http://localhost:5000/api/history
```

### Example Request

```bash
curl http://localhost:5000/api/history
```

### Example Response

```json
{
  "success": true,
  "count": 2,
  "data": [
    {
      "_id": "6820a91ab45c",
      "task": "hounslow",
      "status": "success",
      "recordCount": 3,
      "duration": 2100,
      "startedAt": "2026-05-10T12:00:00Z",
      "completedAt": "2026-05-10T12:00:02Z"
    }
  ]
}
```

---

# 5. Get History Statistics

Returns aggregated statistics of all runs.

| Method | Endpoint         | Description            |
| ------ | ---------------- | ---------------------- |
| GET    | `/history/stats` | Get scraper statistics |

### Full URL

```
http://localhost:5000/api/history/stats
```

### Example Request

```bash
curl http://localhost:5000/api/history/stats
```

### Example Response

```json
{
  "success": true,
  "data": {
    "totalRuns": 10,
    "totalRecords": 42,
    "avgDuration": 1800
  }
}
```

---

# 6. Get Single Run Details

Returns full results for a specific run.

| Method | Endpoint       | Description                   |
| ------ | -------------- | ----------------------------- |
| GET    | `/history/:id` | Get details of one scrape run |

### Example URL

```
http://localhost:5000/api/history/6820a91ab45c
```

### Example Request

```bash
curl http://localhost:5000/api/history/6820a91ab45c
```

---

# 7. Delete One History Record

| Method | Endpoint       | Description    |
| ------ | -------------- | -------------- |
| DELETE | `/history/:id` | Delete one run |

### Example

```
http://localhost:5000/api/history/6820a91ab45c
```

### Example Request

```bash
curl -X DELETE http://localhost:5000/api/history/6820a91ab45c
```

---

# 8. Delete All History

| Method | Endpoint   | Description                |
| ------ | ---------- | -------------------------- |
| DELETE | `/history` | Delete all history records |

### Full URL

```
http://localhost:5000/api/history
```

### Example Request

```bash
curl -X DELETE http://localhost:5000/api/history
```

---





# 8. Scraper Workflow

---

# NSW Scraper Flow

1. Send request to NSW Planning Portal API
2. Receive JSON response
3. Extract planning applications
4. Map fields (PAN number, type, coordinates)
5. Return structured JSON

---

# Hounslow Scraper Flow

The Hounslow planning system is built on **ASP.NET forms with sessions**.

The scraper performs the following steps:

1. Send **GET request** to search page
2. Extract hidden fields:

```
__VIEWSTATE
__EVENTVALIDATION
__VIEWSTATEGENERATOR
```

3. Send **POST request with date range**
4. Parse HTML results using **cheerio**
5. Extract application detail links
6. Visit each detail page
7. Extract:

* Building Control Application number
* Description of Work
* Coordinates
* Source URL

---

# 9. Configuration

Scraper configuration values are located in:

```
src/config/index.js
```

Example:

```js
module.exports = {

  NSW: {
    API_BASE:
      "https://api.planningportal.nsw.gov.au/eplanning/data/v0",
    COUNCIL: "Junee Shire Council",
    PAGE_SIZE: 5
  },

  HOUNSLOW: {
    SEARCH_URL:
      "https://planningandbuilding.hounslow.gov.uk/NECSWS/ES/Presentation/BuildingControl/OnlineBuildingControl/OnlineBuildingControlSearch",
    MAX_RESULTS: 5
  }

};
```

---

# 10. Adding a New Scraper

Steps to add another council scraper:

### 1. Create scraper file

```
src/scrapers/newCouncil.js
```

---

### 2. Implement scraping logic

```js
const scrapeNewCouncil = async () => {
  // scraping logic
  return data;
};

module.exports = { scrapeNewCouncil };
```

---

### 3. Add route

```
src/routes/scrape.js
```

Example:

```js
router.get("/scrape/newcouncil", async (req, res) => {
  const data = await scrapeNewCouncil();
  res.json(data);
});
```

---

# 11. Common Errors

---

### Server not starting

Make sure dependencies are installed:

```bash
npm install
```

---

### Hounslow scraper returns no results

Possible reasons:

* Date range outside available records
* ASP.NET form fields changed
* Session cookies missing

---

### NSW scraper returns empty results

Possible reasons:

* Council filter incorrect
* NSW API endpoint changed

---

# 12. License

This project is for **educational and development purposes**.

```

---

If you want, I can also give you a **:contentReference[oaicite:0]{index=0}** that looks **like a senior developer project**.
```
