# GoDaddy DNS Setup for CardSparky

## Quick Answer

**If your domain is registered with GoDaddy and you're using GoDaddy hosting:**

You should use **GoDaddy's default nameservers**. GoDaddy will automatically handle DNS for you.

**Your current nameservers are correct:**
```
ns1.godaddy.com
ns2.godaddy.com
ns3.godaddy.com
ns4.godaddy.com
ns05.domaincontrol.com
ns06.domaincontrol.com
```

✅ **You're all set!** No changes needed.

---

## What is DNS?

DNS (Domain Name System) translates your domain name (like `cardsparky.com`) into an IP address so visitors can find your website.

**Nameservers** are the servers that store this translation information.

---

## Check Your Current DNS Settings

### Step 1: Log into GoDaddy

1. Go to https://www.godaddy.com
2. Click **Sign In**
3. Enter your email and password
4. Click **My Products**

### Step 2: Find Your Domain

1. Look for **Domains** section
2. Find your domain (e.g., `cardsparky.com`)
3. Click on it to open Domain Settings

### Step 3: Check Nameservers

1. Click **DNS** (or **DNS and Nameservers**)
2. Click **Nameservers**
3. You'll see one of two options:

**Option A: GoDaddy Nameservers (Recommended)**
```
ns1.godaddy.com
ns2.godaddy.com
ns3.godaddy.com
ns4.godaddy.com
ns05.domaincontrol.com
ns06.domaincontrol.com
```

This is what you want. GoDaddy manages DNS automatically. (Note: `domaincontrol.com` is GoDaddy's DNS infrastructure)

**Option B: Custom Nameservers**
```
ns1.example.com
ns2.example.com
```

This means DNS is managed elsewhere (not GoDaddy).

---

## If You Need to Change Nameservers

### To Use GoDaddy Nameservers (Recommended)

1. In Domain Settings, click **DNS** → **Nameservers**
2. Select **GoDaddy Nameservers (recommended)**
3. Click **Save**
4. Click **Continue**
5. If prompted, verify your identity (2-step verification or one-time password)

**Wait 1-48 hours** for changes to propagate globally.

---

## DNS Records You Might Need

Once nameservers are set to GoDaddy, you can manage DNS records in GoDaddy.

### For CardSparky, you'll need:

**A Record (Points domain to your server)**
```
Type: A
Name: @ (or leave blank for root domain)
Value: Your GoDaddy hosting IP address
TTL: 3600 (or default)
```

**www Subdomain (Optional)**
```
Type: A
Name: www
Value: Same IP as above
TTL: 3600
```

**Or use CNAME:**
```
Type: CNAME
Name: www
Value: yourdomain.com
TTL: 3600
```

### To Add/Edit DNS Records in GoDaddy:

1. In Domain Settings, click **DNS**
2. Click **DNS Zone File** (or **Manage Records**)
3. Look for existing **A records**
4. If needed, add or edit records
5. Click **Save**

---

## Common DNS Scenarios

### Scenario 1: Domain + Hosting Both at GoDaddy

**What to do:**
- Use GoDaddy nameservers (default)
- GoDaddy automatically points your domain to your hosting
- No additional DNS setup needed

**Status:** ✅ You're good to go

---

### Scenario 2: Domain at GoDaddy, Hosting Elsewhere

**What to do:**
- Keep GoDaddy nameservers
- In GoDaddy DNS Zone File, update the **A record** to point to your other hosting provider's IP
- Or use **CNAME record** if your hosting provider provides one

**Example:**
```
Type: A
Name: @
Value: 192.168.1.1 (your other hosting IP)
```

---

### Scenario 3: Domain Elsewhere, Hosting at GoDaddy

**What to do:**
- At your domain registrar (not GoDaddy), change nameservers to:
  ```
  ns1.godaddy.com
  ns2.godaddy.com
  ns3.godaddy.com
  ns4.godaddy.com
  ```
- Then manage DNS in GoDaddy

---

## Verify DNS is Working

### Method 1: Using Online Tools

1. Go to https://mxtoolbox.com/
2. Enter your domain (e.g., `cardsparky.com`)
3. Click **DNS Lookup**
4. You should see your nameservers and A record

### Method 2: Using Terminal (Mac/Linux)

```bash
# Check nameservers
nslookup cardsparky.com

# Check A record
dig cardsparky.com

# Check specific nameserver
dig @ns1.godaddy.com cardsparky.com
```

### Method 3: Simple Test

1. Open a browser
2. Go to `https://cardsparky.com`
3. If your site loads, DNS is working ✅

---

## Troubleshooting

### Issue: Site doesn't load after changing DNS

**Solution:**
- DNS changes take 1-48 hours to propagate
- Wait a few hours and try again
- Clear your browser cache (Ctrl+Shift+Delete or Cmd+Shift+Delete)
- Try a different browser or device

### Issue: "DNS_PROBE_FINISHED_NXDOMAIN" error

**Solution:**
- Nameservers might be wrong
- Check GoDaddy Domain Settings → DNS → Nameservers
- Verify they're set to GoDaddy nameservers
- Wait for propagation

### Issue: Email not working after DNS change

**Solution:**
- Check MX records in GoDaddy DNS Zone File
- If using Microsoft 365, verify MX records are correct
- GoDaddy has a guide: "Check your Microsoft 365 DNS settings"

### Issue: Subdomain not working (e.g., www.cardsparky.com)

**Solution:**
- Add CNAME or A record for `www` in GoDaddy DNS Zone File
- Example:
  ```
  Type: CNAME
  Name: www
  Value: cardsparky.com
  ```

---

## For CardSparky Specifically

Since you're using GoDaddy for both domain and hosting:

1. ✅ Keep GoDaddy nameservers (default)
2. ✅ GoDaddy automatically points your domain to your hosting
3. ✅ Your Node.js app will be accessible at `https://cardsparky.com`
4. ✅ No additional DNS configuration needed

**That's it!** Your DNS is already set up correctly.

---

## Quick Reference

| Task | Steps |
|------|-------|
| Check nameservers | My Products → Domains → Domain → DNS → Nameservers |
| Change to GoDaddy NS | Select "GoDaddy Nameservers" → Save |
| Add DNS record | DNS → DNS Zone File → Add Record |
| Check DNS working | Use mxtoolbox.com or `dig` command |
| Wait for changes | 1-48 hours for global propagation |

---

## Need Help?

- **GoDaddy DNS Help:** https://www.godaddy.com/help/manage-dns-records-680
- **GoDaddy Nameservers:** https://www.godaddy.com/help/article/edit-my-domain-nameservers-664
- **DNS Lookup Tool:** https://mxtoolbox.com/
- **DNS Propagation Checker:** https://www.whatsmydns.net/

