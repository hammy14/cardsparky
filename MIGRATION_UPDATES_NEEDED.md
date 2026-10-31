# What Needs Updates After Migration to VPS

## Short Answer

**Minimal updates needed.** Most of your sites will work as-is.

---

## What WON'T Need Updates

### ✅ Your Databases
- No changes needed
- Just export and import
- All data stays the same
- No schema changes required

### ✅ Your Website Files
- No code changes needed
- Just upload to VPS
- Same PHP, HTML, CSS, JavaScript
- All existing functionality works

### ✅ Your Email Accounts
- Can recreate in cPanel
- Same settings as before
- No client configuration needed

### ✅ Your SSL Certificates
- Can reinstall on VPS
- Or get new free SSL from cPanel
- No code changes

### ✅ Your DNS Records
- Just update A record to VPS IP
- Everything else stays the same
- CNAME, MX records unchanged

---

## What MIGHT Need Updates

### ⚠️ Database Connection Strings

**If your sites connect to MySQL:**

**Before (Shared Hosting):**
```php
$host = "localhost";
$user = "cardsparky_user";
$password = "your_password";
$database = "Baseball";
```

**After (VPS):**
```php
$host = "localhost";  // Same
$user = "cardsparky_user";  // Same
$password = "your_password";  // Same
$database = "Baseball";  // Same
```

**Result:** ✅ No changes needed (localhost works on VPS too)

---

### ⚠️ Environment Variables (.env)

**If you have a .env file:**

**Before:**
```
DB_HOST=localhost
DB_USER=cardsparky_user
DB_PASSWORD=your_password
DB_NAMES=Baseball,Basketball,...
```

**After:**
```
DB_HOST=localhost  # Same
DB_USER=cardsparky_user  # Same
DB_PASSWORD=your_password  # Same
DB_NAMES=Baseball,Basketball,...  # Same
```

**Result:** ✅ No changes needed

---

### ⚠️ Absolute File Paths

**If your code uses absolute paths:**

**Before:**
```php
include '/home/username/public_html/config.php';
```

**After (might need update):**
```php
include '/home/username/public_html/config.php';  # Check if path is same
```

**How to check:**
```bash
# SSH into VPS
pwd  # Shows current directory
ls -la /home/  # Shows home directories
```

**Result:** ⚠️ Might need minor updates (usually not)

---

### ⚠️ File Permissions

**If files have specific permissions:**

**Before:**
```bash
chmod 755 /public_html/
chmod 644 /public_html/*.php
```

**After:**
```bash
# May need to reset permissions on VPS
chmod 755 /public_html/
chmod 644 /public_html/*.php
```

**Result:** ⚠️ Might need to reset (usually automatic)

---

## CardSparky Specific

### Your Node.js App

**What needs updating:**

1. **Database credentials** — Update `.env` file
   ```
   DB_HOST=localhost
   DB_USER=your_mysql_user
   DB_PASSWORD=your_mysql_password
   DB_NAMES=Baseball,Basketball,...
   ```

2. **Port configuration** — Usually stays same (3003)
   ```
   PORT=3003
   ```

3. **API URL** — Update if you have hardcoded URLs
   ```
   VITE_API_URL=https://yourdomain.com
   ```

4. **CORS settings** — Update if needed
   ```
   ALLOWED_ORIGINS=https://yourdomain.com
   ```

**What doesn't need updating:**

- ✅ Node.js code (server.js)
- ✅ React code (frontend)
- ✅ Database queries
- ✅ API endpoints
- ✅ Authentication logic

---

## Your 24 Databases

### What Stays the Same

- ✅ Database names (Baseball, Basketball, etc.)
- ✅ Table structures
- ✅ Data
- ✅ Users and permissions
- ✅ Stored procedures
- ✅ Triggers
- ✅ Views

### What Might Change

- ⚠️ Database user credentials (if you create new users)
- ⚠️ User permissions (if you change them)

**Recommendation:** Use same usernames and passwords as before

---

## Your Other Sites (PHP, WordPress, etc.)

### What Stays the Same

- ✅ All PHP code
- ✅ All HTML/CSS/JavaScript
- ✅ All database queries
- ✅ All functionality
- ✅ All plugins (WordPress)
- ✅ All themes

### What Might Need Updates

- ⚠️ Absolute file paths (usually not)
- ⚠️ File permissions (usually automatic)
- ⚠️ Database connection strings (usually not)

**Recommendation:** Just upload files and test

---

## Testing Checklist

After migration, test each site:

### For PHP/WordPress Sites
- [ ] Site loads
- [ ] Database connects
- [ ] Forms work
- [ ] File uploads work
- [ ] Email sends
- [ ] Admin panel works

### For CardSparky (Node.js)
- [ ] Frontend loads
- [ ] API endpoints work
- [ ] Database queries work
- [ ] Authentication works
- [ ] All 24 databases accessible

### For All Sites
- [ ] SSL certificate works
- [ ] Email works
- [ ] DNS resolves
- [ ] No 404 errors
- [ ] No database errors

---

## Common Issues & Fixes

### Issue: "Database connection refused"

**Cause:** Wrong database credentials

**Fix:**
```bash
# Check database exists
mysql -u root -p -e "SHOW DATABASES;"

# Check user exists
mysql -u root -p -e "SELECT user FROM mysql.user;"

# Update .env with correct credentials
```

### Issue: "File not found"

**Cause:** Files not uploaded or wrong path

**Fix:**
```bash
# Check files exist
ls -la /public_html/

# Check permissions
chmod 755 /public_html/
chmod 644 /public_html/*.php
```

### Issue: "Permission denied"

**Cause:** File permissions too restrictive

**Fix:**
```bash
# Fix permissions
chmod 755 /public_html/
chmod 644 /public_html/*.php
chmod 755 /public_html/uploads/
```

### Issue: "API not responding"

**Cause:** Node.js server not running

**Fix:**
```bash
# Check if running
pm2 list

# Check logs
pm2 logs cardsparky

# Restart
pm2 restart cardsparky
```

---

## Update Summary

| Item | Updates Needed | Effort |
|------|---|---|
| Databases | ✅ None | 0 min |
| Database credentials | ⚠️ Maybe | 5 min |
| Website files | ✅ None | 0 min |
| PHP code | ✅ None | 0 min |
| Node.js code | ✅ None | 0 min |
| .env file | ⚠️ Maybe | 5 min |
| File permissions | ⚠️ Maybe | 5 min |
| SSL certificates | ⚠️ Maybe | 10 min |
| DNS records | ✅ Yes | 5 min |
| Email accounts | ⚠️ Maybe | 15 min |

**Total effort:** ~30-45 minutes

---

## Migration Workflow

1. **Export everything** (30 min)
   - Databases
   - Files
   - Email accounts

2. **Set up VPS** (15-30 min)
   - Purchase VPS
   - Wait for setup
   - Get credentials

3. **Import everything** (1-2 hours)
   - Create databases
   - Import data
   - Upload files

4. **Configure** (30 min)
   - Update DNS
   - Update .env
   - Recreate email accounts

5. **Test** (30 min)
   - Test each site
   - Test databases
   - Test email

6. **Go live** (5 min)
   - Update DNS A record
   - Wait for propagation

7. **Verify** (ongoing)
   - Monitor for 30 days
   - Fix any issues
   - Delete old hosting

---

## Bottom Line

**You won't need many updates.** Most of your sites will work as-is:

- ✅ Databases migrate unchanged
- ✅ Files upload unchanged
- ✅ Code works unchanged
- ✅ Functionality works unchanged

**Only minor updates needed:**
- Update DNS A record
- Maybe update .env file
- Maybe reset file permissions
- Maybe recreate email accounts

**Total time:** ~3-4 hours for entire migration

