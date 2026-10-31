# GoDaddy Deployment Guide for CardSparky

## Part 1: Access cPanel and Verify Node.js

### Step 1: Log into GoDaddy and Find cPanel

**Option A: Through GoDaddy Dashboard (Easiest)**

1. Go to https://www.godaddy.com
2. Click **Sign In** (top right)
3. Enter your GoDaddy email and password
4. Click **My Products** (top left)
5. Find **Web Hosting** section
6. Next to your hosting account, click **Manage**
7. You'll see a dashboard with options
8. Click **cPanel Admin** button (or **cPanel** link)

**Option B: Direct URL**

If you know your domain name, go directly to:
```
https://yourdomain.com/cpanel
```

Replace `yourdomain.com` with your actual domain (e.g., `cardsparky.com/cpanel`)

Then enter your cPanel username and password.

---

### Step 2: Find Your cPanel Credentials

If you don't know your cPanel username/password:

1. In GoDaddy dashboard, click **Manage** next to your hosting
2. Look for **cPanel Credentials** or **Account Information**
3. You should see:
   - **cPanel Username** (usually starts with your domain)
   - **Password** (or option to reset it)

---

### Step 3: Verify Node.js is Enabled

Once you're logged into cPanel:

1. Look for **Software** section (or search for "Node.js")
2. Click **Node.js Manager** (or **Node.js Selector**)
3. You should see options to:
   - Create Node.js applications
   - View installed Node.js versions
   - Manage running applications

**If you don't see Node.js Manager:**
- Your plan might not include Node.js support
- Contact GoDaddy support to enable it
- Or upgrade to a plan that includes it

---

### Step 4: Check SSH Access

SSH is needed to run commands on the server.

1. In cPanel, look for **Security** section
2. Click **SSH Access** (or **Terminal**)
3. You should see your SSH credentials:
   - **SSH Host** (e.g., `yourdomain.com` or an IP address)
   - **SSH Port** (usually `22`)
   - **SSH Username** (usually same as cPanel username)

**If SSH is disabled:**
- Click "Enable SSH Access"
- Or contact GoDaddy support

---

## Part 2: Set Up SSH Access (Terminal)

### Step 5: Connect via SSH (Mac/Linux)

Open Terminal on your Mac and run:

```bash
ssh username@yourdomain.com
```

Replace:
- `username` with your cPanel username
- `yourdomain.com` with your domain or SSH host

**Example:**
```bash
ssh texsparky@cardsparky.com
```

When prompted, enter your cPanel password.

**If it doesn't work:**
- Try the SSH host from cPanel (might be an IP address)
- Make sure SSH is enabled in cPanel
- Check your firewall isn't blocking port 22

---

### Step 6: Verify npm and Node.js

Once connected via SSH, run:

```bash
node --version
npm --version
```

You should see version numbers like:
```
v18.16.0
9.6.7
```

If you get "command not found":
- Node.js isn't installed or enabled
- Contact GoDaddy support

---

## Part 3: Deploy CardSparky

### Step 7: Upload Files to GoDaddy

You have two options:

**Option A: Using FTP/SFTP (Easier for beginners)**

1. Download an FTP client:
   - **FileZilla** (free, cross-platform)
   - **Cyberduck** (free, Mac)
   - **WinSCP** (free, Windows)

2. In cPanel, find **FTP Accounts** or **FTP Manager**
3. Create or view FTP credentials:
   - **FTP Host** (e.g., `ftp.yourdomain.com`)
   - **FTP Username**
   - **FTP Password**

4. Open your FTP client and connect:
   - Host: `ftp.yourdomain.com`
   - Username: your FTP username
   - Password: your FTP password
   - Port: `21` (or `22` for SFTP)

5. Navigate to `/public_html/` folder

6. Upload these files from your local `cardsparky/` folder:
   - `dist/` folder (entire folder)
   - `server.js`
   - `package.json`
   - `.env.production` (with your production values)

**Option B: Using SCP (Command line, faster)**

From your local machine:

```bash
# Upload dist folder
scp -r cardsparky/dist username@yourdomain.com:/public_html/

# Upload server.js
scp cardsparky/server.js username@yourdomain.com:/public_html/

# Upload package.json
scp cardsparky/package.json username@yourdomain.com:/public_html/

# Upload .env file (with production values)
scp cardsparky/.env.production username@yourdomain.com:/public_html/.env
```

---

### Step 8: Install Dependencies on Server

SSH into GoDaddy:

```bash
ssh username@yourdomain.com
cd /public_html
npm install --production
```

This installs only the production dependencies (not dev tools).

---

### Step 9: Start Your Node.js Server

**Option A: Using Node.js Manager in cPanel (Easiest)**

1. Go back to cPanel
2. Click **Node.js Manager**
3. Click **Create Application**
4. Fill in:
   - **App Name:** `cardsparky`
   - **Node.js Version:** `18.x` or latest
   - **App Root:** `/public_html`
   - **App URL:** `yourdomain.com`
   - **App Startup File:** `server.js`
5. Click **Create**

cPanel will automatically start and manage your app.

**Option B: Using PM2 (Manual, more control)**

SSH into GoDaddy and run:

```bash
npm install -g pm2
cd /public_html
pm2 start server.js --name "cardsparky"
pm2 startup
pm2 save
```

This starts your server and makes it restart automatically if it crashes.

---

### Step 10: Verify It's Running

**Check via SSH:**

```bash
curl http://localhost:3003/api/auth/test
```

You should get a response (not an error).

**Check via Browser:**

Go to:
```
https://yourdomain.com/api/auth/test
```

You should see a JSON response.

---

## Part 4: Ongoing Development & Deployment

### Workflow for Future Updates

Every time you make changes locally:

```bash
# 1. Test locally
npm run dev
# ... make changes, test ...

# 2. Build for production
npm run build

# 3. Upload to GoDaddy (using SCP or FTP)
scp -r cardsparky/dist username@yourdomain.com:/public_html/
scp cardsparky/server.js username@yourdomain.com:/public_html/

# 4. Restart server (via SSH)
ssh username@yourdomain.com
cd /public_html
pm2 restart cardsparky
# OR if using cPanel Node.js Manager, restart from cPanel UI
```

---

## Part 5: Troubleshooting

### Issue: "Connection refused" or "Cannot connect"

**Solution:**
1. Verify server is running: `pm2 list` (via SSH)
2. Check logs: `pm2 logs cardsparky`
3. Verify port 3003 is open in firewall
4. Check `.env` file has correct database credentials

### Issue: "npm: command not found"

**Solution:**
1. Node.js not installed on server
2. Contact GoDaddy support to enable Node.js
3. Or use cPanel Node.js Manager instead

### Issue: Database connection errors

**Solution:**
1. Verify `.env` file has correct credentials
2. Check database host is accessible from GoDaddy server
3. Verify database user has remote access enabled
4. Test connection: `mysql -h host -u user -p database`

### Issue: "Port 3003 already in use"

**Solution:**
1. Change port in `.env` to something else (e.g., 3004)
2. Or kill existing process: `pm2 kill` then restart

---

## Quick Reference

| Task | Command |
|------|---------|
| SSH into server | `ssh username@yourdomain.com` |
| Navigate to app | `cd /public_html` |
| Install dependencies | `npm install --production` |
| Start with PM2 | `pm2 start server.js --name "cardsparky"` |
| View running apps | `pm2 list` |
| View logs | `pm2 logs cardsparky` |
| Restart app | `pm2 restart cardsparky` |
| Stop app | `pm2 stop cardsparky` |
| Build locally | `npm run build` |
| Upload files | `scp -r dist username@yourdomain.com:/public_html/` |

---

## Next Steps

1. ✅ Log into GoDaddy and access cPanel
2. ✅ Verify Node.js is enabled
3. ✅ Verify SSH access works
4. ✅ Upload files to server
5. ✅ Install dependencies
6. ✅ Start Node.js server
7. ✅ Test that it's running
8. ✅ Set up ongoing deployment workflow

---

## Need Help?

- **GoDaddy Support:** https://www.godaddy.com/help
- **Node.js Docs:** https://nodejs.org/docs/
- **PM2 Docs:** https://pm2.keymetrics.io/docs/
- **cPanel Docs:** https://docs.cpanel.net/

