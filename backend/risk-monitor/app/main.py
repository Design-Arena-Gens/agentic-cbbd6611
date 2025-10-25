from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr
from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta
import feedparser
import requests
from bs4 import BeautifulSoup
import re
from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
import os
from dotenv import load_dotenv
import json
from enum import Enum

load_dotenv()

app = FastAPI()

# Disable CORS. Do not remove this for full-stack development.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins
    allow_credentials=True,
    allow_methods=["*"],  # Allows all methods
    allow_headers=["*"],  # Allows all headers
)

class InMemoryDB:
    def __init__(self):
        self.config = {
            "sources": [
                "https://news.google.com/rss/search?q=automobile+industry",
                "https://www.reuters.com/business/autos-transportation",
                "https://www.autoblog.com/rss.xml"
            ],
            "keywords": [
                "geopolitical",
                "economic downturn",
                "recession",
                "supply chain",
                "chip shortage",
                "trade war",
                "sanctions",
                "inflation",
                "interest rates",
                "bankruptcy",
                "layoffs",
                "strike",
                "regulation",
                "emission standards",
                "tariffs"
            ],
            "industry": "Automobile",
            "emails": [],
            "whatsapp_numbers": [],
            "google_sheets_id": "",
            "sendgrid_api_key": os.getenv("SENDGRID_API_KEY", ""),
            "twilio_account_sid": os.getenv("TWILIO_ACCOUNT_SID", ""),
            "twilio_auth_token": os.getenv("TWILIO_AUTH_TOKEN", ""),
            "twilio_whatsapp_number": os.getenv("TWILIO_WHATSAPP_NUMBER", ""),
            "google_sheets_credentials": os.getenv("GOOGLE_SHEETS_CREDENTIALS", "")
        }
        self.reports = []
        self.alerts = []
        self.scan_history = []

db = InMemoryDB()

class SeverityLevel(str, Enum):
    CRITICAL = "CRITICAL"
    HIGH = "HIGH"
    MEDIUM = "MEDIUM"
    LOW = "LOW"

class RiskCategory(str, Enum):
    GEOPOLITICAL = "Geopolitical"
    ECONOMIC = "Economic"
    OPERATIONAL = "Operational"
    REGULATORY = "Regulatory"
    MARKET = "Market"
    SUPPLY_CHAIN = "Supply Chain"

class ConfigUpdate(BaseModel):
    sources: Optional[List[str]] = None
    keywords: Optional[List[str]] = None
    industry: Optional[str] = None
    emails: Optional[List[EmailStr]] = None
    whatsapp_numbers: Optional[List[str]] = None
    google_sheets_id: Optional[str] = None
    sendgrid_api_key: Optional[str] = None
    twilio_account_sid: Optional[str] = None
    twilio_auth_token: Optional[str] = None
    twilio_whatsapp_number: Optional[str] = None
    google_sheets_credentials: Optional[str] = None

class NewsItem(BaseModel):
    title: str
    url: str
    source: str
    published: str
    summary: str
    matched_keywords: List[str]

class RiskAssessment(BaseModel):
    news_item: NewsItem
    severity: SeverityLevel
    risk_rank: int
    risk_category: RiskCategory
    potential_impact: str
    analysis: str

class Report(BaseModel):
    id: str
    timestamp: datetime
    report_type: str
    risks: List[RiskAssessment]
    summary: str
    total_risks: int
    critical_count: int
    high_count: int
    medium_count: int
    low_count: int

def fetch_rss_feed(url: str) -> List[Dict[str, Any]]:
    try:
        feed = feedparser.parse(url)
        articles = []
        for entry in feed.entries[:20]:
            articles.append({
                "title": entry.get("title", ""),
                "url": entry.get("link", ""),
                "published": entry.get("published", str(datetime.now())),
                "summary": entry.get("summary", entry.get("description", ""))
            })
        return articles
    except Exception as e:
        print(f"Error fetching RSS feed {url}: {e}")
        return []

def fetch_web_page(url: str) -> List[Dict[str, Any]]:
    try:
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
        response = requests.get(url, headers=headers, timeout=10)
        soup = BeautifulSoup(response.content, 'html.parser')
        
        articles = []
        for article in soup.find_all(['article', 'div'], class_=re.compile('article|post|story'), limit=20):
            title_elem = article.find(['h1', 'h2', 'h3', 'a'])
            if title_elem:
                title = title_elem.get_text(strip=True)
                link = article.find('a')
                url_link = link.get('href', '') if link else ''
                if url_link and not url_link.startswith('http'):
                    url_link = requests.compat.urljoin(url, url_link)
                
                summary_elem = article.find(['p', 'div'], class_=re.compile('summary|excerpt|description'))
                summary = summary_elem.get_text(strip=True) if summary_elem else title
                
                articles.append({
                    "title": title,
                    "url": url_link,
                    "published": str(datetime.now()),
                    "summary": summary
                })
        
        return articles
    except Exception as e:
        print(f"Error fetching web page {url}: {e}")
        return []

def scan_news_sources() -> List[NewsItem]:
    all_articles = []
    keywords_lower = [k.lower() for k in db.config["keywords"]]
    
    for source in db.config["sources"]:
        articles = fetch_rss_feed(source)
        if not articles:
            articles = fetch_web_page(source)
        
        for article in articles:
            text = f"{article['title']} {article['summary']}".lower()
            matched = [kw for kw in db.config["keywords"] if kw.lower() in text]
            
            if matched:
                all_articles.append(NewsItem(
                    title=article["title"],
                    url=article["url"],
                    source=source,
                    published=article["published"],
                    summary=article["summary"],
                    matched_keywords=matched
                ))
    
    return all_articles

def assess_risk(news_item: NewsItem) -> RiskAssessment:
    keywords_lower = [k.lower() for k in news_item.matched_keywords]
    
    critical_keywords = ["bankruptcy", "collapse", "crisis", "war", "sanctions"]
    high_keywords = ["recession", "downturn", "layoffs", "strike", "shortage"]
    medium_keywords = ["inflation", "regulation", "tariffs", "interest rates"]
    
    severity = SeverityLevel.LOW
    risk_rank = 1
    
    if any(k in keywords_lower for k in critical_keywords):
        severity = SeverityLevel.CRITICAL
        risk_rank = 4
    elif any(k in keywords_lower for k in high_keywords):
        severity = SeverityLevel.HIGH
        risk_rank = 3
    elif any(k in keywords_lower for k in medium_keywords):
        severity = SeverityLevel.MEDIUM
        risk_rank = 2
    
    risk_category = RiskCategory.MARKET
    if any(k in ["geopolitical", "war", "sanctions", "trade war"] for k in keywords_lower):
        risk_category = RiskCategory.GEOPOLITICAL
    elif any(k in ["recession", "downturn", "inflation", "interest rates"] for k in keywords_lower):
        risk_category = RiskCategory.ECONOMIC
    elif any(k in ["supply chain", "chip shortage", "shortage"] for k in keywords_lower):
        risk_category = RiskCategory.SUPPLY_CHAIN
    elif any(k in ["regulation", "emission standards", "standards"] for k in keywords_lower):
        risk_category = RiskCategory.REGULATORY
    elif any(k in ["layoffs", "strike", "bankruptcy"] for k in keywords_lower):
        risk_category = RiskCategory.OPERATIONAL
    
    potential_impact = f"Potential {severity.value.lower()} impact on {db.config['industry']} industry operations, supply chain, and market position."
    
    analysis = f"This news item has been classified as {severity.value} severity due to keywords: {', '.join(news_item.matched_keywords)}. "
    analysis += f"Category: {risk_category.value}. "
    analysis += f"Immediate attention {'required' if severity in [SeverityLevel.CRITICAL, SeverityLevel.HIGH] else 'recommended'}."
    
    return RiskAssessment(
        news_item=news_item,
        severity=severity,
        risk_rank=risk_rank,
        risk_category=risk_category,
        potential_impact=potential_impact,
        analysis=analysis
    )

def generate_report(report_type: str, risks: List[RiskAssessment]) -> Report:
    risks_sorted = sorted(risks, key=lambda x: x.risk_rank, reverse=True)
    
    critical_count = sum(1 for r in risks if r.severity == SeverityLevel.CRITICAL)
    high_count = sum(1 for r in risks if r.severity == SeverityLevel.HIGH)
    medium_count = sum(1 for r in risks if r.severity == SeverityLevel.MEDIUM)
    low_count = sum(1 for r in risks if r.severity == SeverityLevel.LOW)
    
    summary = f"{report_type.capitalize()} Risk Report for {db.config['industry']} Industry\n"
    summary += f"Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n"
    summary += f"Total Risks Identified: {len(risks)}\n"
    summary += f"Critical: {critical_count}, High: {high_count}, Medium: {medium_count}, Low: {low_count}\n\n"
    
    if critical_count > 0:
        summary += "⚠️ CRITICAL ALERTS REQUIRE IMMEDIATE ATTENTION\n"
    
    report = Report(
        id=f"{report_type}_{datetime.now().strftime('%Y%m%d_%H%M%S')}",
        timestamp=datetime.now(),
        report_type=report_type,
        risks=risks_sorted,
        summary=summary,
        total_risks=len(risks),
        critical_count=critical_count,
        high_count=high_count,
        medium_count=medium_count,
        low_count=low_count
    )
    
    return report

async def send_email_alert(report: Report):
    if not db.config["sendgrid_api_key"] or not db.config["emails"]:
        print("Email not configured")
        return
    
    try:
        from sendgrid import SendGridAPIClient
        from sendgrid.helpers.mail import Mail, Email, To, Content
        
        subject = f"[{report.report_type.upper()}] Risk Alert - {report.critical_count} Critical, {report.high_count} High Priority"
        
        html_content = f"<h2>{report.summary}</h2>"
        html_content += "<h3>Top Risks:</h3><ul>"
        
        for risk in report.risks[:10]:
            html_content += f"<li><strong>[{risk.severity.value}]</strong> {risk.news_item.title}<br>"
            html_content += f"<em>{risk.risk_category.value}</em> - {risk.potential_impact}<br>"
            html_content += f"<a href='{risk.news_item.url}'>Read more</a></li>"
        
        html_content += "</ul>"
        
        sg = SendGridAPIClient(db.config["sendgrid_api_key"])
        
        for email in db.config["emails"]:
            message = Mail(
                from_email=Email("alerts@riskmonitor.ai"),
                to_emails=To(email),
                subject=subject,
                html_content=Content("text/html", html_content)
            )
            response = sg.send(message)
            print(f"Email sent to {email}: {response.status_code}")
    
    except Exception as e:
        print(f"Error sending email: {e}")

async def send_whatsapp_alert(report: Report):
    if not all([db.config["twilio_account_sid"], db.config["twilio_auth_token"], 
                db.config["twilio_whatsapp_number"], db.config["whatsapp_numbers"]]):
        print("WhatsApp not configured")
        return
    
    try:
        from twilio.rest import Client
        
        client = Client(db.config["twilio_account_sid"], db.config["twilio_auth_token"])
        
        message_body = f"🚨 Risk Alert - {db.config['industry']}\n\n"
        message_body += f"Critical: {report.critical_count}, High: {report.high_count}\n\n"
        message_body += "Top 3 Risks:\n"
        
        for i, risk in enumerate(report.risks[:3], 1):
            message_body += f"{i}. [{risk.severity.value}] {risk.news_item.title[:80]}\n"
        
        for number in db.config["whatsapp_numbers"]:
            message = client.messages.create(
                from_=f"whatsapp:{db.config['twilio_whatsapp_number']}",
                body=message_body,
                to=f"whatsapp:{number}"
            )
            print(f"WhatsApp sent to {number}: {message.sid}")
    
    except Exception as e:
        print(f"Error sending WhatsApp: {e}")

async def save_to_google_sheets(report: Report):
    if not db.config["google_sheets_credentials"] or not db.config["google_sheets_id"]:
        print("Google Sheets not configured")
        return
    
    try:
        import gspread
        from oauth2client.service_account import ServiceAccountCredentials
        
        scope = ['https://spreadsheets.google.com/feeds',
                 'https://www.googleapis.com/auth/drive']
        
        creds_dict = json.loads(db.config["google_sheets_credentials"])
        creds = ServiceAccountCredentials.from_json_keyfile_dict(creds_dict, scope)
        client = gspread.authorize(creds)
        
        sheet = client.open_by_key(db.config["google_sheets_id"]).sheet1
        
        if sheet.row_count == 0:
            sheet.append_row(["Timestamp", "Report Type", "Total Risks", "Critical", "High", "Medium", "Low", "Summary"])
        
        for risk in report.risks:
            sheet.append_row([
                report.timestamp.strftime('%Y-%m-%d %H:%M:%S'),
                report.report_type,
                risk.severity.value,
                risk.risk_category.value,
                risk.news_item.title,
                risk.news_item.url,
                risk.potential_impact,
                risk.analysis
            ])
        
        print(f"Report saved to Google Sheets")
    
    except Exception as e:
        print(f"Error saving to Google Sheets: {e}")

async def process_scan(report_type: str = "manual"):
    print(f"Starting {report_type} scan...")
    
    news_items = scan_news_sources()
    print(f"Found {len(news_items)} relevant news items")
    
    risks = [assess_risk(item) for item in news_items]
    
    report = generate_report(report_type, risks)
    
    db.reports.append(report)
    db.scan_history.append({
        "timestamp": datetime.now(),
        "type": report_type,
        "risks_found": len(risks)
    })
    
    critical_high_risks = [r for r in risks if r.severity in [SeverityLevel.CRITICAL, SeverityLevel.HIGH]]
    
    if critical_high_risks and report_type in ["manual", "alert"]:
        alert_report = generate_report("alert", critical_high_risks)
        db.alerts.append(alert_report)
        
        await send_whatsapp_alert(alert_report)
        await send_email_alert(alert_report)
    
    await save_to_google_sheets(report)
    
    if report_type in ["daily", "weekly"]:
        await send_email_alert(report)
    
    print(f"Scan completed: {len(risks)} risks identified")
    return report

scheduler = BackgroundScheduler()

def scheduled_daily_scan():
    import asyncio
    asyncio.run(process_scan("daily"))

def scheduled_weekly_scan():
    import asyncio
    asyncio.run(process_scan("weekly"))

scheduler.add_job(
    scheduled_daily_scan,
    CronTrigger(hour=8, minute=0),
    id='daily_scan',
    replace_existing=True
)

scheduler.add_job(
    scheduled_weekly_scan,
    CronTrigger(day_of_week='mon', hour=9, minute=0),
    id='weekly_scan',
    replace_existing=True
)

@app.on_event("startup")
async def startup_event():
    scheduler.start()
    print("Scheduler started")

@app.on_event("shutdown")
async def shutdown_event():
    scheduler.shutdown()
    print("Scheduler stopped")

@app.get("/healthz")
async def healthz():
    return {"status": "ok"}

@app.get("/api/config")
async def get_config():
    safe_config = {
        "sources": db.config["sources"],
        "keywords": db.config["keywords"],
        "industry": db.config["industry"],
        "emails": db.config["emails"],
        "whatsapp_numbers": db.config["whatsapp_numbers"],
        "google_sheets_id": db.config["google_sheets_id"],
        "has_sendgrid_key": bool(db.config["sendgrid_api_key"]),
        "has_twilio_credentials": bool(db.config["twilio_account_sid"]),
        "has_google_credentials": bool(db.config["google_sheets_credentials"])
    }
    return safe_config

@app.post("/api/config")
async def update_config(config: ConfigUpdate):
    if config.sources is not None:
        db.config["sources"] = config.sources
    if config.keywords is not None:
        db.config["keywords"] = config.keywords
    if config.industry is not None:
        db.config["industry"] = config.industry
    if config.emails is not None:
        db.config["emails"] = config.emails
    if config.whatsapp_numbers is not None:
        db.config["whatsapp_numbers"] = config.whatsapp_numbers
    if config.google_sheets_id is not None:
        db.config["google_sheets_id"] = config.google_sheets_id
    if config.sendgrid_api_key is not None:
        db.config["sendgrid_api_key"] = config.sendgrid_api_key
    if config.twilio_account_sid is not None:
        db.config["twilio_account_sid"] = config.twilio_account_sid
    if config.twilio_auth_token is not None:
        db.config["twilio_auth_token"] = config.twilio_auth_token
    if config.twilio_whatsapp_number is not None:
        db.config["twilio_whatsapp_number"] = config.twilio_whatsapp_number
    if config.google_sheets_credentials is not None:
        db.config["google_sheets_credentials"] = config.google_sheets_credentials
    
    return {"message": "Configuration updated successfully"}

@app.post("/api/scan/manual")
async def manual_scan(background_tasks: BackgroundTasks):
    background_tasks.add_task(process_scan, "manual")
    return {"message": "Manual scan initiated"}

@app.get("/api/reports")
async def get_reports(limit: int = 50):
    return db.reports[-limit:]

@app.get("/api/reports/{report_id}")
async def get_report(report_id: str):
    for report in db.reports:
        if report.id == report_id:
            return report
    raise HTTPException(status_code=404, detail="Report not found")

@app.get("/api/alerts")
async def get_alerts(limit: int = 50):
    return db.alerts[-limit:]

@app.get("/api/scan-history")
async def get_scan_history(limit: int = 100):
    return db.scan_history[-limit:]

@app.get("/api/dashboard/stats")
async def get_dashboard_stats():
    total_reports = len(db.reports)
    total_alerts = len(db.alerts)
    
    recent_reports = db.reports[-10:] if db.reports else []
    total_risks = sum(r.total_risks for r in recent_reports)
    total_critical = sum(r.critical_count for r in recent_reports)
    total_high = sum(r.high_count for r in recent_reports)
    
    return {
        "total_reports": total_reports,
        "total_alerts": total_alerts,
        "total_risks_recent": total_risks,
        "critical_risks_recent": total_critical,
        "high_risks_recent": total_high,
        "last_scan": db.scan_history[-1] if db.scan_history else None,
        "configured_sources": len(db.config["sources"]),
        "configured_keywords": len(db.config["keywords"])
    }

@app.delete("/api/reports")
async def clear_reports():
    db.reports.clear()
    db.alerts.clear()
    db.scan_history.clear()
    return {"message": "All reports cleared"}
