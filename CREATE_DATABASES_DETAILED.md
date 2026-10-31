# Detailed Guide: Create 24 Databases on VPS

## Overview

You need to create 24 empty databases on your new VPS before importing your data.

**Your 24 databases:**
1. Baseball
2. Basketball
3. Football
4. Soccer
5. Hockey
6. MMA
7. Wrestling
8. Racing
9. MiscSports
10. MultiSport
11. Boxing
12. Cricket
13. Formula1
14. Golf
15. Rugby
16. Softball
17. Tennis
18. Gaming
19. Magic
20. Pokemon
21. NonSports
22. Yugioh
23. Funko
24. IndCards
25. Auth
26. ProjectTracker
27. true_crime_db
28. PitchPassport

---

## Method 1: Using cPanel MySQL Database Wizard (Easiest)

### Step 1: Log Into cPanel

1. Go to `https://your-vps-ip:2083` (or use cPanel URL from GoDaddy email)
2. Enter your cPanel username and password
3. Click **Log In**

### Step 2: Find MySQL Database Wizard

1. In cPanel, look for the search box at the top
2. Type `mysql` or `database`
3. Click **MySQL Database Wizard**

### Step 3: Create First Database

**Step 1 of 4: Create a New Database**

1. In the text field, enter: `Baseball`
2. Click **Next Step**

**Step 2 of 4: Create Database User**

1. Username: `cardsparky_user` (or your preferred username)
2. Password: Create a strong password (save it!)
3. Confirm Password: Re-enter password
4. Click **Create User**

**Step 3 of 4: Add User to Database**

1. Select user: `cardsparky_user`
2. Select privileges: Check **All Privileges**
3. Click **Next Step**

**Step 4 of 4: Complete**

1. Click **Complete**
2. You'll see a success message

### Step 4: Repeat for All 24 Databases

Repeat Steps 3 for each database:

```
Baseball ✓
Basketball
Football
Soccer
Hockey
MMA
Wrestling
Racing
MiscSports
MultiSport
Boxing
Cricket
Formula1
Golf
Rugby
Softball
Tennis
Gaming
Magic
Pokemon
NonSports
Yugioh
Funko
IndCards
Auth
ProjectTracker
true_crime_db
PitchPassport
```

**Note:** You can use the same user (`cardsparky_user`) for all databases, or create different users. Using the same user is simpler.

---

## Method 2: Using Command Line (Faster)

### If You Have SSH Access

```bash
# SSH into VPS
ssh root@your-vps-ip

# Log into MySQL
mysql -u root -p
# Enter your MySQL root password

# Create all 24 databases
CREATE DATABASE Baseball;
CREATE DATABASE Basketball;
CREATE DATABASE Football;
CREATE DATABASE Soccer;
CREATE DATABASE Hockey;
CREATE DATABASE MMA;
CREATE DATABASE Wrestling;
CREATE DATABASE Racing;
CREATE DATABASE MiscSports;
CREATE DATABASE MultiSport;
CREATE DATABASE Boxing;
CREATE DATABASE Cricket;
CREATE DATABASE Formula1;
CREATE DATABASE Golf;
CREATE DATABASE Rugby;
CREATE DATABASE Softball;
CREATE DATABASE Tennis;
CREATE DATABASE Gaming;
CREATE DATABASE Magic;
CREATE DATABASE Pokemon;
CREATE DATABASE NonSports;
CREATE DATABASE Yugioh;
CREATE DATABASE Funko;
CREATE DATABASE IndCards;
CREATE DATABASE Auth;
CREATE DATABASE ProjectTracker;
CREATE DATABASE true_crime_db;
CREATE DATABASE PitchPassport;

# Create user (if not already created)
CREATE USER 'cardsparky_user'@'localhost' IDENTIFIED BY 'your_strong_password';

# Grant all privileges to user for all databases
GRANT ALL PRIVILEGES ON *.* TO 'cardsparky_user'@'localhost';

# Flush privileges
FLUSH PRIVILEGES;

# Exit MySQL
EXIT;
```

### Verify Databases Created

```bash
# Log back into MySQL
mysql -u root -p

# List all databases
SHOW DATABASES;

# You should see all 24 databases listed
```

---

## Method 3: Using phpMyAdmin

### Step 1: Access phpMyAdmin

1. In cPanel, click **phpMyAdmin**
2. Log in with your MySQL root credentials

### Step 2: Create Database

1. Click **New** (left sidebar)
2. Enter database name: `Baseball`
3. Collation: `utf8mb4_unicode_ci` (or default)
4. Click **Create**

### Step 3: Repeat for All 24

Repeat Step 2 for each database.

---

## Batch Script (Fastest)

### Create a Script File

```bash
# SSH into VPS
ssh root@your-vps-ip

# Create a script file
cat > create_databases.sql << 'EOF'
CREATE DATABASE Baseball;
CREATE DATABASE Basketball;
CREATE DATABASE Football;
CREATE DATABASE Soccer;
CREATE DATABASE Hockey;
CREATE DATABASE MMA;
CREATE DATABASE Wrestling;
CREATE DATABASE Racing;
CREATE DATABASE MiscSports;
CREATE DATABASE MultiSport;
CREATE DATABASE Boxing;
CREATE DATABASE Cricket;
CREATE DATABASE Formula1;
CREATE DATABASE Golf;
CREATE DATABASE Rugby;
CREATE DATABASE Softball;
CREATE DATABASE Tennis;
CREATE DATABASE Gaming;
CREATE DATABASE Magic;
CREATE DATABASE Pokemon;
CREATE DATABASE NonSports;
CREATE DATABASE Yugioh;
CREATE DATABASE Funko;
CREATE DATABASE IndCards;
CREATE DATABASE Auth;
CREATE DATABASE ProjectTracker;
CREATE DATABASE true_crime_db;
CREATE DATABASE PitchPassport;

CREATE USER 'cardsparky_user'@'localhost' IDENTIFIED BY 'your_strong_password';
GRANT ALL PRIVILEGES ON *.* TO 'cardsparky_user'@'localhost';
FLUSH PRIVILEGES;
EOF

# Run the script
mysql -u root -p < create_databases.sql
```

---

## Verify All Databases Created

### Using cPanel

1. In cPanel, click **MySQL Databases**
2. Scroll down to "Current Databases"
3. You should see all 24 databases listed

### Using Command Line

```bash
# SSH into VPS
ssh root@your-vps-ip

# Log into MySQL
mysql -u root -p

# List all databases
SHOW DATABASES;

# Count databases
SELECT COUNT(*) FROM information_schema.schemata WHERE schema_name NOT IN ('information_schema', 'mysql', 'performance_schema', 'sys');

# Exit
EXIT;
```

---

## Troubleshooting

### Issue: "Access denied for user"

**Solution:**
- Make sure you're using correct MySQL root password
- Try: `mysql -u root -p` and enter password

### Issue: "Database already exists"

**Solution:**
- Database was already created
- Skip to next database
- Or drop and recreate: `DROP DATABASE Baseball; CREATE DATABASE Baseball;`

### Issue: "Can't create database"

**Solution:**
- Check disk space: `df -h`
- Check MySQL is running: `systemctl status mysql`
- Check MySQL error log: `tail -f /var/log/mysql/error.log`

### Issue: "User doesn't have privileges"

**Solution:**
```bash
# Grant privileges
mysql -u root -p
GRANT ALL PRIVILEGES ON *.* TO 'cardsparky_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

---

## Recommended Approach

**For simplicity, use Method 1 (cPanel MySQL Database Wizard):**

1. ✅ Easy to use
2. ✅ Visual interface
3. ✅ No command line needed
4. ✅ Creates user automatically
5. ✅ Grants privileges automatically

**Time estimate:** ~30-45 minutes for all 24 databases

---

## Next Steps

After creating all 24 databases:

1. ✅ Verify all databases created
2. ✅ Export databases from old shared hosting
3. ✅ Import databases into VPS
4. ✅ Verify data imported correctly

---

## Database Creation Checklist

- [ ] Log into cPanel
- [ ] Open MySQL Database Wizard
- [ ] Create Baseball database
- [ ] Create Basketball database
- [ ] Create Football database
- [ ] Create Soccer database
- [ ] Create Hockey database
- [ ] Create MMA database
- [ ] Create Wrestling database
- [ ] Create Racing database
- [ ] Create MiscSports database
- [ ] Create MultiSport database
- [ ] Create Boxing database
- [ ] Create Cricket database
- [ ] Create Formula1 database
- [ ] Create Golf database
- [ ] Create Rugby database
- [ ] Create Softball database
- [ ] Create Tennis database
- [ ] Create Gaming database
- [ ] Create Magic database
- [ ] Create Pokemon database
- [ ] Create NonSports database
- [ ] Create Yugioh database
- [ ] Create Funko database
- [ ] Create IndCards database
- [ ] Create Auth database
- [ ] Create ProjectTracker database
- [ ] Create true_crime_db database
- [ ] Create PitchPassport database
- [ ] Verify all 28 databases created
- [ ] Note database user credentials

---

## Important Notes

### Database Naming

- Use exact same names as your old databases
- Names are case-sensitive on Linux
- Use underscores for spaces (e.g., `true_crime_db`)

### User Credentials

- Save your MySQL user credentials
- You'll need them for:
  - Importing data
  - Configuring .env file
  - Connecting from your app

### Collation

- Use default collation (usually `utf8mb4_unicode_ci`)
- Matches your old databases
- Ensures compatibility

---

## Time Estimate

| Method | Time |
|--------|------|
| cPanel Wizard | 30-45 min |
| Command Line | 5-10 min |
| phpMyAdmin | 20-30 min |
| Batch Script | 5 min |

**Recommended:** cPanel Wizard (easiest, most reliable)

