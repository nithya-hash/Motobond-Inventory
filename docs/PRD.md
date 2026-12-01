INVENTORY MANAGEMENT SYSTEM PRD 
Technology: MERN Stack (MongoDB, Express.js, React.js, Node.js) 
1. Problem Statement 
A company purchases approximately 200 types of adhesive tapes in bulk from different 
vendors. These tapes are supplied in rolls and are used for automotive branding and 
stickering applications. The company supplies its products to Tier 1 and Tier 2 automotive 
suppliers. 
Employees cut specific lengths of tape from larger rolls based on operational requirements. 
After cutting, the remaining portion of the roll is returned to the shelf for future use. 
The company requires an Inventory Management System to track product availability, 
individual roll quantities, stock purchases, tape consumption and remaining roll lengths. The 
system should also provide administrative visibility into inventory levels, vendors and low
stock products. 
2. Project Requirements 
The application must consist of three main sections: 
A. Company Landing Page 
Develop a professional company website showcasing its automotive tape solutions. 
The landing page should include: 
● Company introduction and overview. 
● Products and tape categories. 
● Industries served. 
● Company capabilities. 
● Contact details and enquiry section. 
● Professional navigation and footer. 
B. Employee Portal 
The Employee Portal should be directly accessible without login credentials. 
It should provide the following functionalities: 
1. Inventory View 
● View all available tape products. 
● Search products by name or SKU. 
● View available roll count and total length in metres. 
● View the remaining length of individual rolls. 
2. Add New Stock 
● Select an existing product. 
● Enter the number of rolls received. 
● Enter the length per roll. 
● Record vendor and purchase details. 
● Update inventory automatically. 
3. Tape Cutting / Stock Reduction 
● Select a tape product and an available roll. 
● Enter the required cutting length. 
● Calculate the remaining length automatically. 
● Update the selected roll's available length. 
● Maintain a record of the cutting transaction. 
4. Stock History 
● View stock received and stock consumed. 
● View product and roll details. 
● View transaction date and time. 
C. Admin Portal 
The Admin Portal should be directly accessible without login credentials and include all 
inventory functionalities along with: 
1. Dashboard 
● Total number of products. 
● Total available rolls. 
● Total available inventory in metres. 
● Total inventory value. 
● Low-stock products. 
● Recent stock movements. 
2. Product Management 
● Add, edit and deactivate products. 
● Maintain product name and SKU. 
● Maintain tape category/type. 
● Maintain width and thickness. 
● Maintain brand/manufacturer. 
● Maintain standard roll length. 
● Maintain purchase price and selling price. 
● Define minimum stock levels. 
3. Vendor Management 
● Add and manage vendors. 
● Maintain vendor contact information. 
● View vendor-wise purchase history. 
● Track products purchased from different vendors. 
4. Low-Stock Alerts 
● Set minimum stock levels for each product. 
● Identify products falling below the minimum threshold. 
● Display low-stock notifications on the dashboard. 
3. Important Inventory Workflow 
The inventory system must maintain both the number of available rolls and the total available 
length in metres. 
Example: 
● Original roll length: 100 metres. 
● Length cut: 35 metres. 
● Remaining length: 65 metres. 
The system must automatically update the same roll with the remaining 65 metres and retain 
it in available inventory. 
The following rules must be followed: 
● Every roll must have a unique identification. 
● Each roll's remaining length must be tracked individually. 
● A product may be purchased from multiple vendors. 
● Stock must be updated immediately after every transaction. 
● The system must not allow cutting beyond the available roll length. 
● All stock receipts, cuts and adjustments must be recorded. 
● Damaged or unusable stock must be excluded from available inventory. 
4. Technical & Design Requirements 
● The application must be developed using the MERN stack. 
● Frontend, backend and database must be properly integrated. 
● All major functionalities must work with actual database records. 
● The system must support at least 200 different tape products. 
● Search and filtering should be available. 
● Appropriate form validations and error handling must be implemented. 
● The application must be responsive across desktop, tablet and mobile devices. 
Design Expectations: 
The application should follow a premium, modern B2B design suitable for an automotive 
industrial company. Maintain professional typography, clean layouts, consistent spacing and 
an intuitive dashboard experience. 
Avoid generic templates and cluttered interfaces. 
Reference designs: https://www.adobe.com/ , https://www.paypal.com/us/home ,  
https://www.adyen.com/  
5. Project Instructions & Deliverables 
Deadline: 3 Days from the date of assignment. 
Students must submit: 
1. Complete source code. 
2. Working application or deployed application link. 
3. Database with sample data. 
4. README file with setup and execution instructions. 
5. Brief documentation of AI tools and prompts used. 
6. Development, SEO and Performance Requirements 
1. Do not use the company name “[former name]” anywhere in this project. Use “Motobond 
Industries” as the company name throughout the project, including the website, 
application, documentation and sample data. 
2. The application must have a clean, professional and responsive design across 
desktop, tablet and mobile devices. 
3. Page loading speed, image optimisation, application performance and overall user 
experience must be prioritised. 
4. The company website must follow basic SEO practices, including SEO-friendly 
URLs, meta tags, XML sitemap, robots.txt, Open Graph metadata and Google 
Analytics/Search Console integration. 
Note 
1. AI tools are permitted. Students should use them effectively while minimising unnecessary 
token consumption and must understand the code they generate. 
2. Evaluation will be based on functionality, inventory business logic, UI/UX, code quality, 
problem-solving and effective AI utilisation. 
3. Both Employee and Admin portals must have separate entry points and be accessible directly 
without a user ID or password. Authentication and access-permission enforcement are not 
required for easy evaluation of this project.