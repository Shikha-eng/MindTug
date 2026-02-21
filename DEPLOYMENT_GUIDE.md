# 🚀 Deploying MindTug to Render

This guide will walk you through deploying your MindTug application to Render.

## 📋 Prerequisites

1. **GitHub Account** - Your code should be in a GitHub repository
2. **Render Account** - Sign up at [render.com](https://render.com)
3. **MongoDB Atlas Account** - For hosted database (if not already set up)

## 🔧 Step 1: Prepare Your Code

### 1.1 Ensure Environment Files Are NOT Committed

Your `.gitignore` file already excludes `.env` files. Good! ✅

### 1.2 Push Your Code to GitHub

```bash
git add .
git commit -m "Prepare for Render deployment"
git push origin main
```

## 🗄️ Step 2: Set Up MongoDB Atlas

1. Go to [MongoDB Atlas](https://cloud.mongodb.com/)
2. Navigate to **Network Access** → **Add IP Address**
3. Click **"Allow Access from Anywhere"** (0.0.0.0/0)
4. This allows Render servers to connect to your database
5. Copy your MongoDB connection string (you already have it in your .env)

## 🌐 Step 3: Deploy Backend to Render

### 3.1 Create Web Service

1. Go to [Render Dashboard](https://dashboard.render.com/)
2. Click **"New +"** → Select **"Web Service"**
3. Click **"Connect GitHub"** and authorize Render
4. Select your **MindTug repository**

### 3.2 Configure Backend Service

Use these settings:

- **Name**: `mindtug-backend`
- **Region**: Choose closest to your users (e.g., Oregon)
- **Branch**: `main`
- **Root Directory**: `server`
- **Runtime**: `Node`
- **Build Command**: `npm install`
- **Start Command**: `npm start`
- **Instance Type**: `Free`

### 3.3 Add Environment Variables

Click **"Advanced"** → **"Add Environment Variable"** and add:

```
NODE_ENV=production
PORT=3001
CLIENT_URL=https://your-frontend-url.onrender.com
MONGODB_URI=mongodb+srv://shikhasyadav4_db_user:TK9wNNenpxh2JxGl@cluster0.fwqtpkm.mongodb.net/mindtug?retryWrites=true&w=majority&appName=Cluster0
GEMINI_API_KEY=AIzaSyCHnwnLGVAN-2Bpef50pK5OB4JDf4o2PCs
JWT_SECRET=mindtug_secure_jwt_secret_2026_production
```

⚠️ **Important**: You'll update `CLIENT_URL` after deploying the frontend.

### 3.4 Deploy

1. Click **"Create Web Service"**
2. Wait 5-10 minutes for deployment
3. Copy your backend URL: `https://mindtug-backend.onrender.com`

## 🎨 Step 4: Deploy Frontend to Render

### 4.1 Create Static Site

1. Go to **Render Dashboard** → Click **"New +"** → **"Static Site"**
2. Select the **same GitHub repository**

### 4.2 Configure Frontend

Use these settings:

- **Name**: `mindtug-frontend`
- **Branch**: `main`
- **Root Directory**: Leave empty (root)
- **Build Command**: `npm install && npm run build`
- **Publish Directory**: `dist`

### 4.3 Add Environment Variable

Click **"Advanced"** → **"Add Environment Variable"**:

```
VITE_API_URL=https://mindtug-backend.onrender.com
```

Replace with your actual backend URL from Step 3.4.

### 4.4 Deploy

1. Click **"Create Static Site"**
2. Wait 5-10 minutes for deployment
3. Copy your frontend URL: `https://mindtug-frontend.onrender.com`

## 🔄 Step 5: Update Backend Environment

Now that you have the frontend URL:

1. Go to **Render Dashboard** → Select **mindtug-backend**
2. Go to **"Environment"** tab
3. Update `CLIENT_URL` to your frontend URL:
   ```
   CLIENT_URL=https://mindtug-frontend.onrender.com
   ```
4. Click **"Save Changes"**
5. Backend will automatically redeploy

## ✅ Step 6: Test Your Application

1. Visit your frontend URL: `https://mindtug-frontend.onrender.com`
2. Test user registration and login
3. Test school creation (as teacher)
4. Test battle creation and matchmaking
5. Check browser console for any errors

## 🔍 Step 7: Monitor & Debug

### Check Logs

**Backend Logs:**
1. Render Dashboard → mindtug-backend → **"Logs"** tab
2. Look for any errors or warnings

**Frontend Logs:**
1. Open browser DevTools → **Console** tab
2. Check for API connection errors

### Common Issues

**Issue 1: CORS Error**
- **Solution**: Make sure `CLIENT_URL` in backend exactly matches your frontend URL (no trailing slash)

**Issue 2: Socket Connection Failed**
- **Solution**: Verified! All socket connections now use `VITE_API_URL` ✅

**Issue 3: 404 on Page Refresh**
- **Solution**: Already added `_redirects` file ✅

**Issue 4: Environment Variables Not Working**
- **Solution**: Rebuild after changing env vars (Render auto-rebuilds)

## 🎉 Your App Is Live!

**Frontend**: `https://mindtug-frontend.onrender.com`  
**Backend API**: `https://mindtug-backend.onrender.com`  
**Health Check**: `https://mindtug-backend.onrender.com/api/health`

## 📊 Important Notes

1. **Free Tier Limitations**:
   - Services spin down after 15 minutes of inactivity
   - First request after spin-down may take 30-60 seconds
   - Consider upgrading for 24/7 uptime

2. **Database**:
   - Your MongoDB Atlas database is shared across environments
   - Consider separate databases for dev/staging/production

3. **Security**:
   - Never commit `.env` files
   - Rotate JWT secrets regularly
   - Use strong passwords for production

## 🔧 Updating Your App

To deploy updates:

```bash
git add .
git commit -m "Your update message"
git push origin main
```

Render will automatically rebuild and redeploy both services!

## 🆘 Need Help?

- Check Render logs for detailed error messages
- Visit [Render Docs](https://render.com/docs)
- Check MongoDB Atlas connection string
- Verify all environment variables are set correctly

---

**Deployed by**: Render  
**Built with**: React + Node.js + MongoDB + Socket.io + Phaser
