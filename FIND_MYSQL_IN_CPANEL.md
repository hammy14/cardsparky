# Finding MySQL Database Tools in cPanel

## The Issue

Different cPanel versions have different names and locations for database tools. Here's how to find them:

---

## Where to Look

### In cPanel Home Page

1. **Log into cPanel** — `https://your-vps-ip:2083`
2. **Look for "Databases" section** — Usually in the middle or bottom of the page
3. You should see one or more of these options:

---

## Option 1: "MySQL Databases" (Most Common)

**Location:** cPanel Home → Databases → MySQL Databases

**What you'll see:**
- Create a New Database
- Current Databases
- Add New User
- Current Users
- Manage User Privileges

**This is what you want to click**

---

## Option 2: "MySQL Database Wizard" (Older cPanel)

**Location:** cPanel Home → Databases → MySQL Database Wizard

**What you'll see:**
- Step-by-step wizard to create database
- Easier for beginners

**This is also fine to use**

---

## Option 3: "Database Wizard" (Newer cPanel)

**Location:** cPanel Home → Databases → Database Wizard

**What you'll see:**
- Similar to MySQL Database Wizard
- Newer interface

**This works too**

---

## If You Can't Find It

### Method A: Use Search

1. In cPanel, look for a **search box** at the top
2. Type `mysql` or `database`
3. Click on the result that appears

### Method B: Scroll Down

1. In cPanel home page, scroll down
2. Look for **"Databases"** section
3. You should see MySQL options

### Method C: Look in Different Sections

cPanel organizes tools by category. Look in:
- **Databases** (most likely)
- **SQL Services**
- **Web Applications**

---

## What You're Looking For

You need to find a tool that lets you:
- ✅ Create a new database
- ✅ Create a database user
- ✅ Assign privileges

**Any of these will work:**
- MySQL Databases
- MySQL Database Wizard
- Database Wizard
- Manage My Databases

---

## Step-by-Step: Create Database

### Using "MySQL Databases" (Most Common)

1. **Click "MySQL Databases"** in cPanel
2. **Scroll to "Create New Database"**
3. **Enter database name:** `Baseball`
4. **Click "Create Database"**
5. **Scroll to "Add New User"**
6. **Enter username:** `cardsparky_user`
7. **Enter password:** (strong password)
8. **Click "Create User"**
9. **Scroll to "Add User to Database"**
10. **Select user:** `cardsparky_user`
11. **Select database:** `Baseball`
12. **Check "All Privileges"**
13. **Click "Make Changes"**

---

## Alternative: Use phpMyAdmin

If you can't find MySQL Database tools, use phpMyAdmin instead:

1. **In cPanel, look for "phpMyAdmin"**
2. **Click it**
3. **Log in with MySQL root credentials**
4. **Click "New"** (left sidebar)
5. **Enter database name:** `Baseball`
6. **Click "Create"**

---

## Command Line Method (If GUI Doesn't Work)

If you can't find the GUI tools, use SSH:

```bash
# SSH into VPS
ssh root@your-vps-ip

# Log into MySQL
mysql -u root -p
# Enter MySQL root password

# Create database
CREATE DATABASE Baseball;

# Create user
CREATE USER 'cardsparky_user'@'localhost' IDENTIFIED BY 'your_password';

# Grant privileges
GRANT ALL PRIVILEGES ON *.* TO 'cardsparky_user'@'localhost';

# Flush privileges
FLUSH PRIVILEGES;

# Exit
EXIT;
```

---

## Screenshot Guide

### What cPanel Home Looks Like

```
┌─────────────────────────────────────────┐
│ cPanel Home                             │
├─────────────────────────────────────────┤
│                                         │
│ [Search box at top]                     │
│                                         │
│ ┌─ Files ─────────────────────────────┐ │
│ │ File Manager, FTP Accounts, etc.    │ │
│ └─────────────────────────────────────┘ │
│                                         │
│ ┌─ Databases ─────────────────────────┐ │ ← LOOK HERE
│ │ MySQL Databases                     │ │ ← CLICK THIS
│ │ phpMyAdmin                          │ │
│ │ MySQL Database Wizard               │ │
│ └─────────────────────────────────────┘ │
│                                         │
│ ┌─ Email ──────────────────────────────┐ │
│ │ Email Accounts, Forwarders, etc.    │ │
│ └─────────────────────────────────────┘ │
│                                         │
└─────────────────────────────────────────┘
```

---

## Troubleshooting

### Issue: "I don't see Databases section"

**Solution:**
1. Scroll down on cPanel home page
2. Or use search box at top
3. Or try phpMyAdmin instead

### Issue: "MySQL Databases is grayed out"

**Solution:**
- MySQL might be disabled
- Contact GoDaddy support
- Or use command line method

### Issue: "I see different names"

**Solution:**
- Different cPanel versions use different names
- Look for any option with "MySQL" or "Database" in the name
- They all do the same thing

---

## Quick Reference

| cPanel Version | Location | Tool Name |
|---|---|---|
| Older | Home → Databases | MySQL Database Wizard |
| Current | Home → Databases | MySQL Databases |
| Newer | Home → Databases | Database Wizard |
| Any | Home → Databases | phpMyAdmin |

---

## Next Steps

Once you find the MySQL tool:

1. ✅ Create all 24 databases
2. ✅ Create database user
3. ✅ Assign privileges
4. ✅ Export databases from old hosting
5. ✅ Import into VPS

---

## Need More Help?

- **cPanel Documentation:** https://docs.cpanel.net/cpanel/databases/
- **GoDaddy Help:** https://www.godaddy.com/help
- **Contact GoDaddy Support:** They can show you where it is

