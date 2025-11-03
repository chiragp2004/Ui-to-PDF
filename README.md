🧾 UI to PDF Converter (React + jsPDF)

A React-based dashboard tool that converts your on-screen UI components into downloadable PDF files using jsPDF.
Built for exporting reports, dashboards, and custom layouts directly from the browser.

🚀 Features

📄 Convert dashboards or UI sections into clean PDF files

⚡ Fast, dynamic, and responsive

🧠 Modular structure with reusable components

🎨 Styled with Tailwind CSS

🧰 Lightweight client-side PDF generation using jsPDF

🛠️ Tech Stack

React.js – Frontend framework

Vite – Build tool for fast development

jsPDF – PDF generation library

Tailwind CSS – Styling and layout

🗂️ Folder Structure
dashpdf/
 ┣ 📂 public/
 ┣ 📂 src/
 ┃ ┣ 📂 assets/
 ┃ ┣ 📂 components/
 ┃ ┃ ┗ Dashboard.jsx
 ┃ ┣ 📂 utils/
 ┃ ┃ ┗ exportPDF.jsx
 ┃ ┣ App.jsx
 ┃ ┣ App.css
 ┃ ┣ index.css
 ┃ ┗ main.jsx
 ┣ .gitignore
 ┣ package.json
 ┣ vite.config.js
 ┣ tailwind.config.js
 ┣ postcss.config.js
 ┣ eslint.config.js
 ┣ index.html
 ┣ README.md

⚙️ How It Works

The user clicks “Export to PDF” on the dashboard.

The utility function in exportPDF.jsx captures and processes the selected UI area.

jsPDF formats and generates a downloadable PDF file.

📦 Installation & Setup
# 1️⃣ Clone the repository
git clone https://github.com/chiragp2004/Ui-to-PDF.git
cd dashpdf

# 2️⃣ Install dependencies
npm install

# 3️⃣ Run the development server
npm run dev


The app runs at http://localhost:5173

🚀 Deployment

Easily deploy your app on:

Vercel → https://vercel.com

Netlify → https://netlify.com

npm run build
vercel deploy

✨ Author

Chirag Pandhare
🔗[ GitHub Profile](https://github.com/chiragp2004)