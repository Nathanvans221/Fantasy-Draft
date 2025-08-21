# Deploy to Vercel

Since you already have a Vercel account and this repo is on GitHub, deployment is super easy:

## Option 1: Import from GitHub (Recommended)

1. Go to [vercel.com/new](https://vercel.com/new)
2. Click **"Import Project"**
3. Select **"Import Git Repository"**
4. Choose your `Fantasy-Draft` repository
5. Click **"Deploy"**
   - All settings are pre-configured in `vercel.json`
   - No need to change anything
6. Wait ~1 minute for deployment
7. Your app will be live at a URL like `fantasy-draft.vercel.app`

## Option 2: Vercel CLI

```bash
# Install Vercel CLI if you haven't
npm i -g vercel

# Deploy
vercel

# Follow prompts:
# - Link to existing project? No (first time)
# - What's your project name? fantasy-draft
# - In which directory is your code? ./ (current)
# - Want to override settings? No
```

## Auto-Deploy Setup

After first deployment, Vercel automatically:
- Deploys every push to `main` branch (Production)
- Creates preview deployments for pull requests
- Provides instant rollback options

## Your Live URLs

After deployment you'll get:
- **Production**: `your-project-name.vercel.app`
- **Preview**: Unique URL for each commit
- **Custom Domain**: Can add in Vercel dashboard

## Build Settings (Already Configured)

The `vercel.json` file has everything set:
```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "rewrites": [{ "source": "/(.*)", "destination": "/" }]
}
```

## That's It!

Your PPR Auction Draft Tracker will be live in under a minute! 🚀