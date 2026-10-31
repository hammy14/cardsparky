# How to Import .sql Files into Your VPS Databases

## Overview

You have .sql files exported from your old shared hosting. Now you need to import them into your new VPS databases.

**Three methods:**
1. **phpMyAdmin** (easiest, visual)
2. **Command line** (fastest)
3. **cPanel File Manager** (alternative)

---

## Method 1: Using phpMyAdmin (Easiest)

### Step 1: Access phpMyAdmin

1. **Log into cPanel** — `https://your-vps-ip:2083`
2. **Look for "phpMyAdmin"** in the Databases section
3. **Click phpMyAdmin**
4. **Log in** with your MySQL root credentials

### Step 2: Select Your Database

1. **In the left sidebar**, click the database name (e.g., `Baseball`)
2. You should see the database is empty (no tables yet)

### Step 3: Import the .sql File

1. **Click the "Import" tab** (top menu)
2. **Click "Choose File"** button
3. **Select your .sql file** (e.g., `Baseball.sql`)
4. **Scroll down and click "Import"**
5. **Wait for import to complete**
6. You should see a success message

### Step 4: Verify Import

1. **Click the "Structure" tab**
2. You should see all your tables listed
3. **Click a table name** to see the data

### Step 5: Repeat for All 24 Databases

Repeat Steps 2-4 for each database:
- Baseball ✓
- Basketball
- Football
- Soccer
- Hockey
- MMA
- Wrestling
- Racing
- MiscSports
- MultiSport
- Boxing
- Cricket
- Formula1
- Golf
- Rugby
- Softball
- Tennis
- Gaming
- Magic
- Pokemon
- NonSports
- Yugioh
- Funko
- IndCards
- Auth
- ProjectTracker
- true_crime_db
- PitchPassport

**Time estimate:** 30-45 minutes for all 28 databases

---

## Method 2: Using Command Line (Faster)

### Step 1: Upload .sql Files to VPS

First, you need to get your .sql files onto the VPS.

**Option A: Using SCP (from your local machine)**

```bash
# Upload all .sql files to VPS
scp ~/cardsparky_backup/*.sql root@your-vps-ip:/root/

# Or upload one at a time
scp ~/cardsparky_backup/Baseball.sql root@your-vps-ip:/root/
```

**Option B: Using FTP**

1. Connect to VPS via FTP
2. Upload all .sql files to a folder (e.g., `/root/sql_files/`)

### Step 2: Import Each Database

```bash
# SSH into VPS
ssh root@your-vps-ip

# Navigate to where your .sql files are
cd /root/

# Import each database
mysql -u root -p Baseball < Baseball.sql
mysql -u root -p Basketball < Basketball.sql
mysql -u root -p Football < Football.sql
mysql -u root -p Soccer < Soccer.sql
mysql -u root -p Hockey < Hockey.sql
mysql -u root -p MMA < MMA.sql
mysql -u root -p Wrestling < Wrestling.sql
mysql -u root -p Racing < Racing.sql
mysql -u root -p MiscSports < MiscSports.sql
mysql -u root -p MultiSport < MultiSport.sql
mysql -u root -p Boxing < Boxing.sql
mysql -u root -p Cricket < Cricket.sql
mysql -u root -p Formula1 < Formula1.sql
mysql -u root -p Golf < Golf.sql
mysql -u root -p Rugby < Rugby.sql
mysql -u root -p Softball < Softball.sql
mysql -u root -p Tennis < Tennis.sql
mysql -u root -p Gaming < Gaming.sql
mysql -u root -p Magic < Magic.sql
mysql -u root -p Pokemon < Pokemon.sql
mysql -u root -p NonSports < NonSports.sql
mysql -u root -p Yugioh < Yugioh.sql
mysql -u root -p Funko < Funko.sql
mysql -u root -p IndCards < IndCards.sql
mysql -u root -p Auth < Auth.sql
mysql -u root -p ProjectTracker < ProjectTracker.sql
mysql -u root -p true_crime_db < true_crime_db.sql
mysql -u root -p PitchPassport < PitchPassport.sql
```

**When prompted, enter your MySQL root password for each import.**

### Step 3: Verify Imports

```bash
# SSH into VPS
ssh root@your-vps-ip

# Log into MySQL
mysql -u root -p

# List all databases
SHOW DATABASES;

# Check tables in a database
USE Baseball;
SHOW TABLES;

# Count rows in a table
SELECT COUNT(*) FROM table_name;

# Exit
EXIT;
```

**Time estimate:** 5-10 minutes for all 28 databases

---

## Method 3: Batch Import Script (Fastest)

### Create a Script to Import All at Once

```bash
# SSH into VPS
ssh root@your-vps-ip

# Create a script file
cat > import_all_databases.sh << 'EOF'
#!/bin/bash

# List of databases
databases=(
  "Baseball"
  "Basketball"
  "Football"
  "Soccer"
  "Hockey"
  "MMA"
  "Wrestling"
  "Racing"
  "MiscSports"
  "MultiSport"
  "Boxing"
  "Cricket"
  "Formula1"
  "Golf"
  "Rugby"
  "Softball"
  "Tennis"
  "Gaming"
  "Magic"
  "Pokemon"
  "NonSports"
  "Yugioh"
  "Funko"
  "IndCards"
  "Auth"
  "ProjectTracker"
  "true_crime_db"
  "PitchPassport"
)

# Import each database
for db in "${databases[@]}"; do
  echo "Importing $db..."
  mysql -u root -p < "$db.sql"
  echo "$db imported successfully!"
done

echo "All databases imported!"
EOF

# Make script executable
chmod +x import_all_databases.sh

# Run the script
./import_all_databases.sh
```

**Time estimate:** 5 minutes for all 28 databases

---

## Method 4: Using cPanel File Manager

### Step 1: Upload .sql Files

1. **In cPanel, click "File Manager"**
2. **Navigate to `/home/username/`**
3. **Create a new folder** (e.g., `sql_files`)
4. **Upload all .sql files** to this folder

### Step 2: Import via Command Line

```bash
# SSH into VPS
ssh root@your-vps-ip

# Navigate to uploaded files
cd /home/username/sql_files/

# Import databases
mysql -u root -p Baseball < Baseball.sql
# ... repeat for all databases
```

---

## Troubleshooting

### Issue: "File not found"

**Solution:**
- Make sure .sql file is in the correct directory
- Check file name spelling (case-sensitive on Linux)
- Verify file was uploaded successfully

```bash
# List files in directory
ls -la /root/*.sql
```

### Issue: "Access denied for user"

**Solution:**
- Make sure you're using correct MySQL root password
- Try: `mysql -u root -p` and enter password

### Issue: "Database doesn't exist"

**Solution:**
- Make sure you created the database first
- Check database name matches .sql file name
- Create database if missing:
  ```bash
  mysql -u root -p
  CREATE DATABASE Baseball;
  EXIT;
  ```

### Issue: "Import hangs or is slow"

**Solution:**
- Large databases take time
- Don't interrupt the process
- Check progress:
  ```bash
  # In another terminal
  mysql -u root -p
  USE Baseball;
  SHOW TABLES;
  SELECT COUNT(*) FROM table_name;
  ```

### Issue: "Out of memory"

**Solution:**
- Increase MySQL max_allowed_packet:
  ```bash
  mysql -u root -p
  SET GLOBAL max_allowed_packet=1073741824;
  EXIT;
  ```

---

## Recommended Approach

**For simplicity:** Use **Method 1 (phpMyAdmin)**
- Visual interface
- Easy to verify
- No command line needed
- Time: 30-45 minutes

**For speed:** Use **Method 2 or 3 (Command Line)**
- Faster
- Requires SSH access
- Time: 5-10 minutes

**My recommendation:** Use **Method 2 (Command Line)** if you're comfortable with SSH, otherwise use **Method 1 (phpMyAdmin)**

---

## Step-by-Step Summary

### Using phpMyAdmin (Easiest)

1. ✅ Log into cPanel
2. ✅ Click phpMyAdmin
3. ✅ Select database (e.g., Baseball)
4. ✅ Click Import tab
5. ✅ Choose .sql file
6. ✅ Click Import
7. ✅ Repeat for all 28 databases

### Using Command Line (Fastest)

1. ✅ Upload .sql files to VPS (SCP or FTP)
2. ✅ SSH into VPS
3. ✅ Run: `mysql -u root -p DatabaseName < DatabaseName.sql`
4. ✅ Repeat for all 28 databases

---

## Verification Checklist

After importing all databases:

- [ ] All 28 databases created
- [ ] All .sql files imported
- [ ] All tables exist in each database
- [ ] Data looks correct
- [ ] No error messages
- [ ] Row counts match old hosting

### Verify Command

```bash
# SSH into VPS
ssh root@your-vps-ip

# Log into MySQL
mysql -u root -p

# Check all databases
SHOW DATABASES;

# Check tables in each database
USE Baseball;
SHOW TABLES;
SELECT COUNT(*) FROM table_name;

# Repeat for other databases
USE Basketball;
SHOW TABLES;
# ... etc
```

---

## Time Estimates

| Method | Time |
|--------|------|
| phpMyAdmin | 30-45 min |
| Command Line | 5-10 min |
| Batch Script | 5 min |
| cPanel File Manager | 15-20 min |

---

## Next Steps

After importing all databases:

1. ✅ Verify all data imported correctly
2. ✅ Update .env file with database credentials
3. ✅ Upload website files to VPS
4. ✅ Update DNS to point to VPS
5. ✅ Test website and API
6. ✅ Verify all 28 databases accessible

