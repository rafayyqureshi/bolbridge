// Fictional examples written for Threadline. The first half of every
// section is English, the second half Roman Urdu including code switching.
(function (root) {
const routes = [
  ['Payments', 'hand-coins', 'Payments desk'],
  ['Delivery', 'box', 'Logistics team'],
  ['Returns', 'rotate-ccw', 'Returns desk'],
  ['Order changes', 'pen-line', 'Orders team'],
  ['Account', 'user-round', 'Account support'],
  ['Product help', 'message-circle-question', 'Product team']
]
const train = [
`My card was charged twice
Payment went through but checkout says failed
I need a copy of the invoice
Where is my payment receipt
The bank declined my debit card
Why was my credit card billed two times
Money deducted but no order confirmation
A duplicate charge appeared on my statement
Is cash on delivery accepted
Can I pay using a mobile wallet
I am unable to complete the payment
Payment stuck on pending after bank transfer
My promo code will not apply at checkout
Discount voucher is showing invalid
Please explain the extra amount on the bill
I paid online but the rider is asking me to pay again
Card se do baar paisay kat gaye
Meri payment fail ho rahi hai
Bank se raqam kat gayi magar order confirm nahi hua
Pese cut hogaye aur payment pending dikha raha
Cash on delivery pe payment kar sakta hun
Mujhe bill ki copy chahiye
Invoice mail kar dain
Paison ki deduction do dafa hui hai
Card accept nahi ho raha
Easypaisa se adaigi kaise karun
Mere account se paise do martaba nikle
JazzCash transfer kiya lekin paid nahi likha
Discount code kaam nahin kar raha
Kya qiston pe payment hogi
Mera voucher lag nahi raha
Mujhe online payment ki rasheed bhej dein`,
`Where is my parcel
I have not received my order yet
Delivery is late by three days
The package says delivered but nothing arrived
Send me a tracking link
When will my parcel arrive
My shipment is stuck in transit
What is the expected delivery date
The tracking number is not updating
The courier never called
Rider marked delivery failed without coming
Can you track this package
Shipping time to Lahore
Will my order reach me tomorrow
Package lost in the mail
Order still waiting to be dispatched
Mera parcel kab ayega
Abhi tak order nahi mila
Delivery mein kitna time lagega
Samaan ghar nahi pohncha
Tracking number bhej dein
Courier wala aaya hi nahi
Mera parcel kahan hai
Order abhi tak dispatch nahi hua
Paanch din ho gaye intezar karte hue
App delivered bolti hai lekin mujhe parcel nahi mila
Kal tak delivery hojayegi kya
Rider ka phone number chahiye
Tracking update nahi ho rahi
Shipment ruki hui hai
Karachi pohanchne mein kitne din lagenge
Mera samaan ab tak kyun nahin aya`,
`I want to return this product
How long will my refund take
Can you exchange this shirt for a larger size
The item arrived damaged
My box contains the wrong product
I need my money back
Return pickup has not been scheduled
Please send a return label
Broken glass inside the package
One item is missing from the box
I received a defective charger
Refund approved but not credited to my card
The shoes do not fit and I need an exchange
How many days do I get to return an item
My new headphones stopped working
The bottle leaked on arrival
Mujhe cheez wapas karni hai
Refund abhi tak nahi aya
Size chota nikla exchange karwana hai
Parcel mein ghalat cheez bhej di
Toota hua samaan mila
Paise wapis kab milenge
Product kharab nikla hai
Return ke liye pickup kab hoga
Dabbay mein aik item kam hai
Kapra phata hua nikla
Jootay fit nahi aaye badalwane hain
Paisa wapas kar dein
Ghalat rang ki shirt mili
Exchange ki policy kya hai
Refund approve hogaya magar paisay nahi mile
Damaged product ki replacement chahiye`,
`Please cancel my order
I entered the wrong shipping address
Change my phone number on this order
Remove one item from my order
Can you add another notebook before dispatch
I ordered the wrong size by mistake
Change the delivery location to my office
I need to update my address before shipping
Cancel one of my two orders
Can I change the color before you ship
I placed a duplicate order by accident
Please edit the quantity to three
I want to switch the delivery slot
Stop the order before it leaves
I no longer need the order
Please change the name on the order
Mera order cancel kar do
Address ghalat likh diya tha
Order mein number change karna hai
Delivery ka pata badal dein
Ghalti se do order ho gaye
Dispatch se pehle rang badal sakte hain
Aik cheez aur order mein daal dein
Is order se aik item hata dein
Order ki quantity kam karni hai
Mujhe order mansookh karna hai
Ghar ki jagah office bhej dein
Naam ghalat darj ho gaya usay theek karein
Mujhe ab ye order nahin chahiye
Bhejne se pehle size change kar dein
Makan ka number update karwana hai
Kal ki bajaye jumay ko bhejna hai`,
`I cannot log in to my account
I forgot my password
Reset link has expired
I am locked out of my profile
The verification code never arrived
OTP is not coming to my mobile
Please help me sign in
I want to close my account
Update the email on my profile
My account was disabled
I am unable to register
Sign up keeps failing
The app keeps logging me out
My password reset email is missing
How can I change my account password
I cannot verify my email
Login nahi ho raha
Password bhool gaya hun
Mere mobile par OTP nahi aa raha
Account lock ho gaya hai
Password reset ka link bhejein
Profile ka email badalna hai
Naya account nahi ban raha
Mujhe sign in karne mein masla hai
Verification code abhi tak nahi mila
Mera account band kar dein
Apna password yaad nahi
Bar bar logout kyun ho jata hai
Account khul nahi raha
Email verify nahi ho rahi
Meri ID block ho gayi
Registration mein dikkat aa rahi hai`,
`Is this item in stock
When will the blue model be available again
Do you sell a larger size
What material is this bag made from
Please share the size chart
Is this charger compatible with my phone
How long is the warranty
Can I see more product photos
Which colors are available
What are the dimensions of the table
Does the camera include batteries
Is this an original product
How much does this cost
What is the battery life
Is the fabric washable
Will you restock the black shoes
Kya ye stock mein hai
Ye kis kapray ka bana hai
Iski qeemat kitni hai
Black color available hai kya
Kya warranty milti hai
Size chart bhej dein
Ye original hai ya copy
Iski aur tasveerein mil sakti hain
Large size kab ayega stock mein
Kon kon se rang hain
Iske sath charger bhi milta hai
Battery kitni der chalti hai
Kya ye mere phone ke sath chalega
Is table ki lambai kya hai
Dobara stock kab aayega
Is product ki details bata dein`
]
const holdout = [
`Checkout rejected three different cards
There are two deductions for just one purchase
Need an invoice for the accounts team
Do you take payment at the door
The charged amount ignores my coupon
My wallet is empty after a failed transaction
Payment hogai lekin confirmation nahi aayi
Sirf ek order pe double pese katt gaye
Kya cash mein ada karna mumkin hai
Voucher accept kyun nahi karte
Bill par itne zyada paise kyun hain
Raseed meri email pe dobara bhejain`,
`The parcel tracking page hasn't moved since Friday
What day should I expect the driver
My package is well past its arrival date
No shipping update in a week
It says delivered but my front desk has nothing
How do I check where the courier is now
Aaj bhi mera samaan nahi pahuncha
Rider ne bina call kiye failed laga diya
Meri shipment kis sheher mein hai
Ab aur kitni dair lage gi parcel aane mein
Mujhe order ka status check karna hai
Tracking pe kal se wohi jagah dikha raha hai`,
`Would like a refund for a cracked mug
My parcel contained only one of two cups
The delivered shirt is the wrong colour
Exchange this medium for a small please
Still waiting for the credit from a return
Can I send this back without its box
Refund ki raqam kab credit hogi
Iski jagah doosra piece bhej dein ye toota hai
Mujhay apnay paisay waapis chaiye
Do mangwaye thay sirf aik mila
Return karne ki aakhri tareekh kya hai
Shoes tight hain exchange ho jaye ga`,
`Cancel both purchases from yesterday
Could you correct the apartment number before it ships
I clicked buy twice by mistake
Switch the shipping address to my college
Change my order from blue to white
Please hold this until next Monday
Galti se small order kiya large kar dein
Parcel nikalne se pehle cancel ho sakta hai
Ghar ka pata theek karna hai
Order mai se aik shirt nikaal dein
Delivery aaj ke bajaye kal chahye
Order pe mobile number ghalat dala tha`,
`I am unable to access my profile
Please resend my sign-in code
The password reset button does nothing
Why is my account suspended
I need to delete my customer account
Email verification gets stuck at the last step
Login karte hi bahar aa jata hun
OTP teen dafa manga phone pe kuch nahi aya
Purana password yaad nahin hai
Meri profile se email kaise change hogi
Naya user register kyun nahi ho rha
ID dubara khol dein block dikha rahi hai`,
`Is this backpack waterproof
Do you have a size guide for children
Will this work with my tablet
Which accessories come with the camera
How many months of warranty do you offer
Do you still have red in stock
Ye size phir kab available hoga
Iski price kya hogi
Is model ki photo mil jaye gi
Kya ye asli leather ka hai
Kitne saal ki warranty hai is pe
Charger box mein shamil hai ya alag lena hoga`
]
function expand(groups) {
  return groups.flatMap((group,label) => {
    const rows = group.split('\n')
    return rows.map((text,k) => ({text,label,lang:k < rows.length / 2 ? 'English':'Roman Urdu'}))
  })
}
const samples = [
 ['Hira Malik','Double charge at checkout','Roman Urdu','Salam, kal sirf aik order kiya tha lekin mere card se do baar paisay kat gaye. Bank app mein bhi dono charges nazar aa rahe hain. Please check kar dein.'],
 ['Zain Ahmed','Still waiting for my parcel','English','The courier says my parcel was delivered yesterday, but nobody at home received it. Could you check the tracking for me?'],
 ['Maya Shah','Different size needed','Roman Urdu','Shoes ka size chota hai. Doosra size mil jaye ga ya pehle wala wapis bhejna hoga?'],
 ['Omar Ali','Wrong flat number','English','I just placed an order and entered the wrong delivery address. Can you change my apartment number before it ships?'],
 ['Noor Khan','No verification code','Roman Urdu','Mujhe login karna hai magar phone par verification code nahi aa raha. OTP teen dafa try kiya.'],
 ['Sara Hussain','Checking availability','English','Will the small canvas bag be back in stock soon? Which colors are available?'],
 ['Faraz Iqbal','Problem with yesterday’s order','English','Can you help with the order from yesterday? Something went wrong and no one has called.'],
 ['Alina Raza','Waiting for money back','Roman Urdu','Return ko saat din ho gaye. Abhi tak bank mein refund nahi aya. Mere paisay kab wapas milenge?'],
 ['Saad Anwar','Delivery instructions','Roman Urdu','Kal office band hai. Delivery ka address change karwana tha, kya parcel ghar bhej dein ge?'],
 ['Aisha Munir','Account access','English','I forgot my password and the reset link has expired. Can you help me sign in again?'],
 ['Sameer Mir','Coffee maker question','English','Do you have a manual for this model? I need the dimensions and the length of the warranty.'],
 ['Sana Akram','Voucher at checkout','Roman Urdu','App mein discount ka message tha lekin mera voucher checkout pe kaam nahi kar raha.']
]
const data = {routes, train:expand(train), holdout:expand(holdout), samples}
if (typeof module !== 'undefined') module.exports = data
else root.TLData = data
})(globalThis)
