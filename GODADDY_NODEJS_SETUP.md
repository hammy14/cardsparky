# GoDaddy Node.js Setup for CardSparky

## Good News ✅

**GoDaddy Web Hosting Ultimate DOES support Node.js!**

The Node.js manager might just be hidden or need to be accessed differently.

---

## How to Find Node.js in cPanel

### Method 1: Search (Most Reliable)

1. In cPanel, look for the **search box** at the top
2. Type `node` or `nodejs`
3. You should see **"Setup Node.js App"** or **"Node.js Application Manager"**
4. Click on it

### Method 2: Manual Navigation

Look for these sections:

**Software/Development Section:**
- Scroll down in cPanel
- Look for **"Software"** or **"Development"** category
- Click **"Node.js Application Manager"** or **"Setup Node.js App"**

### Method 3: Direct URL

Try accessing it directly:
```
https://yourdomain.com:2083/cpsess[sessionid]/frontend/paper_lantern/nodejs/index.html
```

Or ask GoDaddy support to enable it if it's not showing.

---

## If Node.js Still Doesn't Appear

### Option A: Contact GoDaddy Support

1. In cPanel, click **Help** or **Support**
2. Tell them: "I need to enable Node.js Application Manager on my Web Hosting Ultimate account"
3. They can enable it for you

### Option B: Use SSH Terminal Instead

If Node.js Manager isn't available, you can still deploy using SSH:

1. In cPanel, search for **"Terminal"** or **"SSH"**
2. Click **"Terminal"**
3. You'll get a command line interface
4. Follow the SSH deployment steps below

---

## Deploying CardSparky via SSH (If Node.js Manager Unavailable)

### Step 1: Upload Files

Use FTP or SCP to upload:
- `dist/` folder
- `server.js`
- `package.json`
- `.env` (with production values)

To `/public_html/` on your GoDaddy server.

### Step 2: SSH into Your Server

From your local terminal:

```bash
ssh username@yourdomain.com
```

Replace `username` with your cPanel username.

### Step 3: Navigate to Your App

```bash
cd /public_html
```

### Step 4: Install Dependencies

```bash
npm install --production
```

### Step 5: Start Your App with PM2

```bash
# Install PM2 globally
npm install -g pm2

# Start your app
pm2 start server.js --name "cardsparky"

# Make it restart on reboot
pm2 startup
pm2 save
```

### Step 6: Verify It's Running

```bash
pm2 list
```

You should see `cardsparky` with status `online`.

---

## Troubleshooting

### Issue: "npm: command not found"

**Solution:**
- Node.js might not be installed on your account
- Contact GoDaddy support to enable Node.js
- Or upgrade to a plan that includes Node.js

### Issue: "pm2: command not found"

**Solution:**
```bash
npm install -g pm2
```

### Issue: Port already in use

**Solution:**
- Change the port in your `.env` file
- Or kill the existing process:
  ```bash
  pm2 kill
  pm2 start server.js --name "cardsparky"
  ```

### Issue: Database connection errors

**Solution:**
1. Verify `.env` has correct database credentials
2. Check database host is accessible from GoDaddy
3. Test connection:
   ```bash
   mysql -h host -u user -p database
   ```

---

## Node.js Versions on GoDaddy

GoDaddy supports:
- Node.js LTS 24 (current, as of Nov 2025)
- Node.js LTS 20
- Node.js LTS 18
- Older versions (being phased out)

Your `package.json` should work with any of these versions.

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
| Check Node version | `node --version` |
| Check npm version | `npm --version` |

---

## Next Steps

1. ✅ Try searching for "Node.js" in cPanel
2. ✅ If found, use Node.js Application Manager
3. ✅ If not found, use SSH + PM2 method above
4. ✅ Upload your files
5. ✅ Install dependencies
6. ✅ Start your app
7. ✅ Test at yourdomain.com

---

## Need Help?

- **GoDaddy Node.js Help:** https://www.godaddy.com/help
- **PM2 Documentation:** https://pm2.keymetrics.io/docs/
- **Node.js Documentation:** https://nodejs.org/docs/

