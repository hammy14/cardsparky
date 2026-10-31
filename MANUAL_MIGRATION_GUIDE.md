# Manual Migration Guide: Shared Hosting → VPS

## Overview

You'll need to:
1. **Export databases** from shared hosting
2. **Export files** from shared hosting
3. **Set up new VPS** with cPanel
4. **Import databases** into VPS
5. **Upload files** to VPS
6. **Update DNS** to point to VPS
7. **Test everything**
8. **Delete old shared hosting** (after 30 days)

---

## Step 1: Export Your Databases

### Export All 24 Databases

**Method A: Using phpMyAdmin (Easiest)**

1. Log into your shared hosting cPanel
2. Click **phpMyAdmin**
3. For each database:
   - Click the database name (left sidebar)
   - Click **Export** (top menu)
   - Select **Quick** or **Custom**
   - Format: **SQL**
   - Click **Go**
   - Save the `.sql` file to your computer
4. Repeat for all 24 databases

**Naming convention:** `database_name.sql`

**Example files:**
- `Baseball.sql`
- `Basketball.sql`
- `Football.sql`
- etc.

### Export All Databases at Once (Advanced)

**Using command line (if you have SSH access):**

```bash
# SSH into shared hosting
ssh username@yourdomain.com

# Export all databases
mysqldump -u username -p --all-databases > all_databases.sql

# Download the file
# Use SCP or FTP to download all_databases.sql
```

---

## Step 2: Export Your Files

### Export Website Files

**Method A: Using FTP (Easiest)**

1. Download FileZilla or similar FTP client
2. Connect to your shared hosting FTP:
   - Host: `ftp.yourdomain.com`
   - Username: Your FTP username
   - Password: Your FTP password
3. Navigate to `/public_html/`
4. Download all files to your computer
5. Save to a folder like `~/cardsparky_backup/`

**Method B: Using cPanel File Manager**

1. Log into cPanel
2. Click **File Manager**
3. Navigate to `/public_html/`
4. Select all files
5. Click **Compress** (creates a `.zip`)
6. Download the `.zip` file
7. Extract on your computer

**Method C: Using SSH/SCP (Fastest)**

```bash
# From your local machine
scp -r username@yourdomain.com:/public_html/* ~/cardsparky_backup/
```

---

## Step 3: Set Up New VPS

### Purchase VPS Plan 2

1. Go to GoDaddy.com
2. My Products → Web Hosting
3. Click **Upgrade** or **Change Plan**
4. Select **VPS Hosting**
5. Choose **Standard Performance**
6. Select **Plan 2** (2 vCPU / 4 GB RAM / $12.99/mo)
7. Choose **cPanel** control panel
8. Choose **Managed** support level
9. Complete checkout

### Wait for VPS Setup

- GoDaddy will set up your VPS (usually 15-30 minutes)
- You'll receive an email with:
  - VPS IP address
  - cPanel login credentials
  - WHM login credentials
  - SSH credentials

### Log Into Your New VPS

1. Go to `https://your-vps-ip:2083` (or use cPanel URL from email)
2. Enter cPanel username and password
3. You're in!

---

## Step 4: Create Databases on VPS

### Create Each Database

1. In cPanel, click **MySQL Database Wizard**
2. For each database:
   - Step 1: Enter database name (e.g., `Baseball`)
   - Step 2: Create database user (e.g., `cardsparky_user`)
   - Step 3: Set password
   - Step 4: Assign all privileges
3. Repeat for all 24 databases

**Or use command line:**

```bash
# SSH into VPS
ssh root@your-vps-ip

# Create database
mysql -u root -p
CREATE DATABASE Baseball;
CREATE DATABASE Basketball;
# ... repeat for all 24
```

---

## Step 5: Import Databases

### Import Using phpMyAdmin (Easiest)

1. In VPS cPanel, click **phpMyAdmin**
2. For each database:
   - Click the database name (left sidebar)
   - Click **Import** (top menu)
   - Click **Choose File**
   - Select your `.sql` file (e.g., `Baseball.sql`)
   - Click **Go**
   - Wait for import to complete
3. Repeat for all 24 databases

### Import Using Command Line (Faster)

```bash
# SSH into VPS
ssh root@your-vps-ip

# Import all databases at once
mysql -u root -p < all_databases.sql

# Or import one at a time
mysql -u root -p Baseball < Baseball.sql
mysql -u root -p Basketball < Basketball.sql
# ... repeat for all 24
```

### Verify Imports

```bash
# SSH into VPS
mysql -u root -p

# List all databases
SHOW DATABASES;

# Check table count in each database
USE Baseball;
SHOW TABLES;
```

---

## Step 6: Upload Files to VPS

### Upload Using FTP

1. In VPS cPanel, create FTP account:
   - Click **FTP Accounts**
   - Create new account
   - Note the FTP credentials
2. Connect with FileZilla:
   - Host: Your VPS IP or domain
   - Username: FTP username
   - Password: FTP password
3. Navigate to `/public_html/`
4. Upload all your files

### Upload Using SCP (Faster)

```bash
# From your local machine
scp -r ~/cardsparky_backup/* username@your-vps-ip:/public_html/
```

### Upload Using SSH

```bash
# SSH into VPS
ssh root@your-vps-ip

# Create directory
mkdir -p /public_html/cardsparky

# Upload files (from local machine)
scp -r ~/cardsparky_backup/* root@your-vps-ip:/public_html/
```

---

## Step 7: Update DNS

### Point Domain to VPS

1. Go to GoDaddy.com
2. My Products → Domains
3. Click your domain
4. Click **DNS** → **DNS Zone File**
5. Find the **A record** for `@` (root domain)
6. Change the value to your **VPS IP address**
7. Save

**Example:**
```
Type: A
Name: @
Value: 123.45.67.89 (your VPS IP)
TTL: 3600
```

### Update www Subdomain (Optional)

```
Type: CNAME
Name: www
Value: yourdomain.com
TTL: 3600
```

### Wait for DNS Propagation

- Changes take 1-48 hours to propagate globally
- Check with: https://www.whatsmydns.net/

---

## Step 8: Update Configuration Files

### Update .env File

1. SSH into VPS
2. Edit `.env` file:
   ```bash
   nano /public_html/.env
   ```
3. Update database credentials:
   ```
   DB_HOST=localhost (or your VPS IP)
   DB_USER=your_mysql_user
   DB_PASSWORD=your_mysql_password
   DB_NAMES=Baseball,Basketball,Football,...
   DB_PORT=3306
   ```
4. Save (Ctrl+X, then Y, then Enter)

### Update Node.js Configuration

1. Verify `server.js` is in `/public_html/`
2. Verify `package.json` is in `/public_html/`
3. Install dependencies:
   ```bash
   cd /public_html
   npm install --production
   ```

---

## Step 9: Start Node.js Server

### Using cPanel Node.js Manager

1. In cPanel, search for **Node.js**
2. Click **Node.js Application Manager**
3. Click **Create Application**
4. Fill in:
   - **App Name:** cardsparky
   - **Node.js Version:** 18.x or latest
   - **App Root:** /public_html
   - **App URL:** yourdomain.com
   - **App Startup File:** server.js
5. Click **Create**

### Using PM2 (Command Line)

```bash
# SSH into VPS
ssh root@your-vps-ip

# Navigate to app
cd /public_html

# Install PM2
npm install -g pm2

# Start app
pm2 start server.js --name "cardsparky"

# Make it restart on reboot
pm2 startup
pm2 save

# Check status
pm2 list
```

---

## Step 10: Test Everything

### Test Database Connection

```bash
# SSH into VPS
ssh root@your-vps-ip

# Test MySQL
mysql -u root -p
SHOW DATABASES;
USE Baseball;
SHOW TABLES;
```

### Test Website

1. Open browser
2. Go to `https://yourdomain.com`
3. Should see your site
4. Check browser console for errors

### Test API

```bash
# Test API endpoint
curl https://yourdomain.com/api/auth/test

# Should return JSON response
```

---

## Step 11: Verify All Databases

### Check Each Database

1. In VPS cPanel → phpMyAdmin
2. For each database:
   - Click database name
   - Verify tables exist
   - Check row counts
   - Compare with old hosting

### Quick Check Script

```bash
# SSH into VPS
mysql -u root -p -e "SELECT table_schema, COUNT(*) as table_count FROM information_schema.tables WHERE table_schema NOT IN ('information_schema', 'mysql', 'performance_schema') GROUP BY table_schema;"
```

---

## Step 12: Delete Old Shared Hosting (After 30 Days)

**Wait 30 days to ensure everything works on VPS**

Then:
1. Go to GoDaddy.com
2. My Products → Web Hosting
3. Click your old shared hosting account
4. Click **Cancel**
5. Confirm cancellation

---

## Troubleshooting

### Issue: "Database connection refused"

**Solution:**
- Verify database credentials in `.env`
- Check MySQL is running: `systemctl status mysql`
- Verify database exists: `mysql -u root -p -e "SHOW DATABASES;"`

### Issue: "Files not uploading"

**Solution:**
- Check FTP credentials
- Verify `/public_html/` directory exists
- Check file permissions: `chmod 755 /public_html/`

### Issue: "Node.js not starting"

**Solution:**
- Check logs: `pm2 logs cardsparky`
- Verify `server.js` exists
- Verify dependencies installed: `npm list`
- Check port not in use: `lsof -i :3003`

### Issue: "DNS not resolving"

**Solution:**
- Wait 1-48 hours for propagation
- Check DNS: `nslookup yourdomain.com`
- Verify A record points to VPS IP
- Clear browser cache

---

## Timeline

| Step | Time | Action |
|------|------|--------|
| 1 | Now | Export databases (30 min) |
| 2 | Now | Export files (30 min) |
| 3 | Now | Purchase VPS |
| 4 | 15-30 min | VPS setup complete |
| 5 | Now | Create databases on VPS (15 min) |
| 6 | Now | Import databases (30 min) |
| 7 | Now | Upload files (30 min) |
| 8 | Now | Update DNS |
| 9 | 1-48 hours | DNS propagates |
| 10 | Now | Start Node.js server |
| 11 | Now | Test everything |
| 12 | 30 days | Delete old hosting |

**Total time:** ~3-4 hours (plus DNS propagation)

---

## Checklist

- [ ] Export all 24 databases
- [ ] Export all files
- [ ] Purchase VPS Plan 2
- [ ] Receive VPS credentials
- [ ] Log into VPS cPanel
- [ ] Create 24 databases on VPS
- [ ] Import all databases
- [ ] Upload all files
- [ ] Update DNS A record
- [ ] Update .env file
- [ ] Install npm dependencies
- [ ] Start Node.js server
- [ ] Test website
- [ ] Test API
- [ ] Verify all databases
- [ ] Wait 30 days
- [ ] Delete old hosting

---

## Need Help?

- **GoDaddy Support:** https://www.godaddy.com/help
- **MySQL Docs:** https://dev.mysql.com/doc/
- **Node.js Docs:** https://nodejs.org/docs/
- **PM2 Docs:** https://pm2.keymetrics.io/docs/

