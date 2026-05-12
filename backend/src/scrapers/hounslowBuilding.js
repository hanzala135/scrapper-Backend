"use strict";

const got = require("got");
const cheerio = require("cheerio");
const { CookieJar } = require("tough-cookie");
const { HttpsProxyAgent } = require("hpagent");
const proj4 = require("proj4");

const BASE = "https://planningandbuilding.hounslow.gov.uk";

const SEARCH_PAGE =
  BASE +
  "/NECSWS/ES/Presentation/BuildingControl/OnlineBuildingControl/OnlineBuildingControlSearch";

const SEARCH_RESULTS =
  BASE +
  "/NECSWS/ES/Presentation/BuildingControl/OnlineBuildingControl/OnlineBuildingControlSearchResults";

const OVERVIEW_PAGE =
  BASE +
  "/NECSWS/ES/Presentation/BuildingControl/OnlineBuildingControl/OnlineBuildingControlOverview";

const PROXY = process.env.PROXY || "";

const cookieJar = new CookieJar();

const client = got.extend({
  cookieJar,
  agent: PROXY ? { https: new HttpsProxyAgent({ proxy: PROXY }) } : undefined,
  responseType: "text",
  headers: {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/122 Safari/537.36",
  },
});

const osgb36 =
  "+proj=tmerc +lat_0=49 +lon_0=-2 +k=0.9996012717 +x_0=400000 +y_0=-100000 +ellps=airy +datum=OSGB36 +units=m +no_defs";

const convertToLatLng = (easting, northing) => {
  if (!easting || !northing) return null;

  const [lng, lat] = proj4(osgb36, proj4.WGS84, [
    parseFloat(easting),
    parseFloat(northing),
  ]);

  return { lat, lng };
};

const getSearchPage = async () => {
  await client.get(SEARCH_PAGE);
};

const searchApplications = async (fromDate, toDate) => {
  const res = await client.post(SEARCH_RESULTS, {
    form: {
      SearchFor: "BCApplications",
      StatusOptions: "CustomDateRange",
      SortOptions: "SortedByMostRecent",
      FromDate: fromDate,
      ToDate: toDate,
      DisplayMapSearch: "False",
    },
  });

  return res.body;
};

const parseApplications = (html) => {
  const $ = cheerio.load(html);

  const jsonText = $("#hidSearchResultsJson").val();
  if (!jsonText) throw new Error("No JSON found");

  const data = JSON.parse(jsonText);

  return (data.SearchResults || []).map((item) => {
    const appId = item.ApplicationNumber || item.ApplicationId;

    // 🔥 FIX 1: correct HTML address extraction
    const htmlAddress = $(
      `a[href*="applicationNumber=${encodeURIComponent(appId)}"]`,
    )
      .closest(".row")
      .find(".SearchResultsToHighlight")
      .first()
      .text()
      .trim();

    let address =
      item?.Address?.SingleLine ||
      item?.Address?.DisplayAddress ||
      htmlAddress ||
      "";

    return {
      applicationId: appId,
      description: item.Description?.trim(),
      address,
      notice: item.ApplicationType,
      status: item.ApplicationStage || item.Status,
      validatedDate: item.Validated || item.Received,
    };
  });
};

const getCoordinatesFromGIS = async (applicationId, guid) => {
  try {
    if (!guid) return null;

    const url =
      `${BASE}/NECSWS/ES/Presentation/BuildingControl/OnlineBuildingControl/OnlineBuildingControlOverview` +
      `?applicationNumber=${encodeURIComponent(applicationId)}&guid=${guid}`;

    const res = await client.get(url, {
      headers: {
        Referer: SEARCH_PAGE,
      },
    });

    const $ = cheerio.load(res.body);

    let easting = "";
    let northing = "";

    $("table tr").each((_, el) => {
      const tds = $(el).find("td");

      const key = $(tds[0]).text().trim().toLowerCase();
      const value = $(tds[1]).text().trim();

      if (key.includes("easting")) easting = value;
      if (key.includes("northing")) northing = value;
    });

    return easting && northing ? { easting, northing } : null;
  } catch (err) {
    console.log("❌ GIS ERROR:", err.message);
    return null;
  }
};

const scrapeHounslowBuilding = async ({ fromDate, toDate }) => {
  console.log("🚀 Running Hounslow Scraper...");

  await getSearchPage();

  const html = await searchApplications(fromDate, toDate);
  const apps = parseApplications(html).slice(0, 5);

  if (!apps.length) {
    console.log("⚠️ No applications found");
    return [];
  }

  if (!apps.length) {
    console.log("⚠️ No applications found");
    return [];
  }

  const results = [];

  for (const app of apps) {
    try {
      const match = html.match(
        new RegExp(`${app.applicationId}.*?guid=([a-f0-9-]+)`),
      );

      const guid = match?.[1];

      const coords = await getCoordinatesFromGIS(app.applicationId, guid);

      let finalCoords = null;

      if (coords?.easting && coords?.northing) {
        const latlng = convertToLatLng(coords.easting, coords.northing);

        finalCoords = {
          ...coords,
          ...latlng,
        };
      }

      results.push({
        buildingControlApplication: app.applicationId,
        address: app.address,
        notice: app.notice,
        descriptionOfWork: app.description,
        status: app.status,
        validatedDate: app.validatedDate,
        coordinates: finalCoords,
      });

      await new Promise((r) => setTimeout(r, 700));
    } catch (err) {
      console.log(`❌ Error (${app.applicationId}):`, err.message);
    }
  }
   console.log(`✅ Hounslow → scraped ${results.length} record(s)`);
  return results;
};

module.exports = { scrapeHounslowBuilding };