-- KLR Law Publishers — seed: settings, 10 categories, 50 demo books.
-- Run after schema.sql. Safe to re-run: existing rows are kept
-- (settings only inserted once, categories/books matched by name/title).
-- Demo books carry demo = true and image_ref 'demo:<cover>' — the photos
-- are bundled in client/src/assets/covers/. Admin can edit/delete them.

insert into public.settings (id, data) values (1, '{"storeName":"KLR Law Publishers","announcement":"Established in 1982 · Civil & Criminal Law Publications","heroHeading":"Civil & Criminal Law, published with authority.","heroText":"KLR Law Publishers has served the legal profession since 1982 — an extensive collection of law books, the latest legal publications, law reports and journals, and preparation material for judicial examinations, printed and manufactured in-house.","heroImageRef":"","heritageHeading":"A publishing house built on the written law.","heritageText":"Established in 1982, KLR Law Publishers — KLR Publication — has grown into a comprehensive legal resource: civil and criminal law publications, law reports and journals, and material prepared for judicial examinations. Behind every volume stands a professional team and a professional legal environment, with printing and manufacturing carried out in-house.","environmentHeading":"A professional legal environment","environmentText":"Professional Team & Operations, a Professional Legal Environment, and Supporting Legal Professionals — work conducted to the standards of the courts and chambers these books serve.","printingHeading":"In-house printing & manufacturing","printingText":"KLR prints and manufactures its own publications in-house. Keeping production within the house means every volume is made under the publisher''s own eye — Quality, Precision, Production.","printingImageRef":"","footerText":"KLR Publication · Established 1982 · Civil & Criminal Law Publications","logoRef":"","contactPhone":"","contactEmail":"","contactAddress":"","deliveryCharge":0,"freeDeliveryThreshold":0,"codEnabled":true,"onlinePaymentEnabled":false}'::jsonb)
on conflict (id) do nothing;

insert into public.categories (name, description, sort_order, active)
select 'Civil & Criminal Law Publications', 'Civil and criminal law publications from an extensive collection of law books, supporting legal professionals since 1982.', 0, true
where not exists (select 1 from public.categories where name = 'Civil & Criminal Law Publications');
insert into public.categories (name, description, sort_order, active)
select 'Latest Legal Publications', 'The newest titles from KLR Law Publishers — current civil and criminal law publications.', 1, true
where not exists (select 1 from public.categories where name = 'Latest Legal Publications');
insert into public.categories (name, description, sort_order, active)
select 'Law Reports & Journals', 'Law reports and journals published by KLR Publication for chambers, courts and libraries.', 2, true
where not exists (select 1 from public.categories where name = 'Law Reports & Journals');
insert into public.categories (name, description, sort_order, active)
select 'Judicial Examination Preparation', 'Preparation material for judicial examinations, drawn from the house''s civil and criminal law publications.', 3, true
where not exists (select 1 from public.categories where name = 'Judicial Examination Preparation');
insert into public.categories (name, description, sort_order, active)
select 'Extensive Collection of Law Books', 'An extensive collection of law books gathered under one publishing house since 1982.', 4, true
where not exists (select 1 from public.categories where name = 'Extensive Collection of Law Books');
insert into public.categories (name, description, sort_order, active)
select 'Comprehensive Legal Resources', 'Comprehensive legal resources: publications, reports, journals and examination preparation.', 5, true
where not exists (select 1 from public.categories where name = 'Comprehensive Legal Resources');
insert into public.categories (name, description, sort_order, active)
select 'Textbooks', 'Textbooks for students of the law — civil, criminal and constitutional law, jurisprudence and legal studies.', 6, true
where not exists (select 1 from public.categories where name = 'Textbooks');
insert into public.categories (name, description, sort_order, active)
select 'eBooks', 'Digital eBook editions of KLR publications for reading and study anywhere.', 7, true
where not exists (select 1 from public.categories where name = 'eBooks');
insert into public.categories (name, description, sort_order, active)
select 'Bare Acts', 'Bare act editions of statutes, printed for chambers, courts and study.', 8, true
where not exists (select 1 from public.categories where name = 'Bare Acts');
insert into public.categories (name, description, sort_order, active)
select 'Reference Books', 'Reference books for the law library — dictionaries, encyclopedias, maxims and citation guides.', 9, true
where not exists (select 1 from public.categories where name = 'Reference Books');

insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Civil Procedure — Principles & Practice', 'KLR Editorial', c.id, 4850, 5600, 14, false, 'demo:civil-procedure', 'Principles and practice of civil procedure, prepared for legal professionals and students of the law. Demo book — Admin can edit or replace it with a real title.', true, false, true, true
from public.categories c where c.name = 'Civil & Criminal Law Publications'
and not exists (select 1 from public.books where title = 'Civil Procedure — Principles & Practice');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Criminal Law — Commentary & Case Notes', 'KLR Editorial', c.id, 5250, null, 9, false, 'demo:criminal-law', 'Commentary and case notes on criminal law from the KLR collection. Demo book — Admin can edit or replace it with a real title.', false, false, true, true
from public.categories c where c.name = 'Civil & Criminal Law Publications'
and not exists (select 1 from public.books where title = 'Criminal Law — Commentary & Case Notes');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Latest Legal Publications — Annual Digest 2026', 'KLR Editorial', c.id, 3950, 4500, 20, false, 'demo:annual-digest', 'The newest titles from KLR Law Publishers gathered in one annual digest. Demo book — Admin can edit or replace it with a real title.', true, true, true, true
from public.categories c where c.name = 'Latest Legal Publications'
and not exists (select 1 from public.books where title = 'Latest Legal Publications — Annual Digest 2026');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'New Amendments & Legal Updates', 'KLR Editorial', c.id, 2750, null, 16, false, 'demo:legal-updates', 'Current amendments and legal updates for practice and study. Demo book — Admin can edit or replace it with a real title.', false, true, true, true
from public.categories c where c.name = 'Latest Legal Publications'
and not exists (select 1 from public.books where title = 'New Amendments & Legal Updates');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Law Reports & Journals — Bound Volume I', 'KLR Editorial', c.id, 6800, null, 6, false, 'demo:reports-volume-1', 'Law reports and journals published by KLR Publication for chambers, courts and libraries. Demo book — Admin can edit or replace it with a real title.', true, false, true, true
from public.categories c where c.name = 'Law Reports & Journals'
and not exists (select 1 from public.books where title = 'Law Reports & Journals — Bound Volume I');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Law Reports & Journals — Bound Volume II', 'KLR Editorial', c.id, 6800, null, 0, false, 'demo:reports-volume-2', 'The second bound volume of law reports and journals. Demo book — Admin can edit or replace it with a real title.', false, false, true, true
from public.categories c where c.name = 'Law Reports & Journals'
and not exists (select 1 from public.books where title = 'Law Reports & Journals — Bound Volume II');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Judicial Examination Preparation — Complete Guide', 'KLR Editorial', c.id, 3450, 3950, 25, false, 'demo:judicial-guide', 'Preparation material for judicial examinations, drawn from the house''s civil and criminal law publications. Demo book — Admin can edit or replace it with a real title.', false, true, true, true
from public.categories c where c.name = 'Judicial Examination Preparation'
and not exists (select 1 from public.books where title = 'Judicial Examination Preparation — Complete Guide');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Judicial Examination — Solved Papers & Notes', 'KLR Editorial', c.id, 2950, null, 3, false, 'demo:judicial-papers', 'Solved papers and notes for judicial examination candidates. Demo book — Admin can edit or replace it with a real title.', false, false, true, true
from public.categories c where c.name = 'Judicial Examination Preparation'
and not exists (select 1 from public.books where title = 'Judicial Examination — Solved Papers & Notes');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'The Extensive Collection of Law Books — Catalogue Edition', 'KLR Editorial', c.id, 4250, null, 11, false, 'demo:extensive-collection', 'An extensive collection of law books gathered under one publishing house since 1982. Demo book — Admin can edit or replace it with a real title.', false, false, true, true
from public.categories c where c.name = 'Extensive Collection of Law Books'
and not exists (select 1 from public.books where title = 'The Extensive Collection of Law Books — Catalogue Edition');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Classics of Civil & Criminal Law', 'KLR Editorial', c.id, 5950, null, 7, false, 'demo:classics', 'Classic civil and criminal law titles from the KLR collection. Demo book — Admin can edit or replace it with a real title.', true, false, true, true
from public.categories c where c.name = 'Extensive Collection of Law Books'
and not exists (select 1 from public.books where title = 'Classics of Civil & Criminal Law');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Comprehensive Legal Resources — Reference Manual', 'KLR Editorial', c.id, 4650, null, 12, false, 'demo:legal-resources', 'Comprehensive legal resources: publications, reports, journals and examination preparation in one reference. Demo book — Admin can edit or replace it with a real title.', false, false, true, true
from public.categories c where c.name = 'Comprehensive Legal Resources'
and not exists (select 1 from public.books where title = 'Comprehensive Legal Resources — Reference Manual');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Legal Research & Drafting Handbook', 'KLR Editorial', c.id, 3150, 3600, 18, false, 'demo:research-drafting', 'A practical handbook of legal research and drafting. Demo book — Admin can edit or replace it with a real title.', false, true, true, true
from public.categories c where c.name = 'Comprehensive Legal Resources'
and not exists (select 1 from public.books where title = 'Legal Research & Drafting Handbook');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Evidence Law — Principles & Commentary', 'KLR Editorial', c.id, 4950, null, 10, false, 'demo:evidence-law', 'Principles of evidence law with commentary for practice and study. Demo book — Admin can edit or replace it with a real title.', false, false, true, true
from public.categories c where c.name = 'Civil & Criminal Law Publications'
and not exists (select 1 from public.books where title = 'Evidence Law — Principles & Commentary');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Contract Law — Practice & Precedents', 'KLR Editorial', c.id, 4450, 5100, 13, false, 'demo:contract-law', 'Contract law practice and precedents from the KLR collection. Demo book — Admin can edit or replace it with a real title.', true, false, true, true
from public.categories c where c.name = 'Civil & Criminal Law Publications'
and not exists (select 1 from public.books where title = 'Contract Law — Practice & Precedents');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Penal Code — Annotated Commentary', 'KLR Editorial', c.id, 5650, null, 8, false, 'demo:penal-code', 'Annotated commentary on the penal code for legal professionals. Demo book — Admin can edit or replace it with a real title.', false, false, true, true
from public.categories c where c.name = 'Civil & Criminal Law Publications'
and not exists (select 1 from public.books where title = 'Penal Code — Annotated Commentary');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Latest Judgments & Legal Commentary', 'KLR Editorial', c.id, 3850, null, 15, false, 'demo:latest-judgments', 'The latest judgments with legal commentary from KLR Law Publishers. Demo book — Admin can edit or replace it with a real title.', false, true, true, true
from public.categories c where c.name = 'Latest Legal Publications'
and not exists (select 1 from public.books where title = 'Latest Judgments & Legal Commentary');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Recent Amendments — Practice Update', 'KLR Editorial', c.id, 2950, 3400, 17, false, 'demo:recent-amendments', 'A practice update on recent amendments to civil and criminal law. Demo book — Admin can edit or replace it with a real title.', false, true, true, true
from public.categories c where c.name = 'Latest Legal Publications'
and not exists (select 1 from public.books where title = 'Recent Amendments — Practice Update');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'New Legal Publications — Monthly Review', 'KLR Editorial', c.id, 3250, null, 12, false, 'demo:monthly-review', 'A monthly review of new legal publications from the house. Demo book — Admin can edit or replace it with a real title.', false, false, true, true
from public.categories c where c.name = 'Latest Legal Publications'
and not exists (select 1 from public.books where title = 'New Legal Publications — Monthly Review');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Law Reports & Journals — Bound Volume III', 'KLR Editorial', c.id, 6800, null, 5, false, 'demo:reports-volume-3', 'The third bound volume of law reports and journals. Demo book — Admin can edit or replace it with a real title.', true, false, true, true
from public.categories c where c.name = 'Law Reports & Journals'
and not exists (select 1 from public.books where title = 'Law Reports & Journals — Bound Volume III');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Journals of Law — Annual Compilation', 'KLR Editorial', c.id, 5450, null, 9, false, 'demo:journals-compilation', 'An annual compilation of law journals for chambers and libraries. Demo book — Admin can edit or replace it with a real title.', false, false, true, true
from public.categories c where c.name = 'Law Reports & Journals'
and not exists (select 1 from public.books where title = 'Journals of Law — Annual Compilation');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Court Reports — Selected Judgments', 'KLR Editorial', c.id, 6250, 6950, 4, false, 'demo:court-reports', 'Selected judgments gathered in court reports by KLR Publication. Demo book — Admin can edit or replace it with a real title.', false, false, true, true
from public.categories c where c.name = 'Law Reports & Journals'
and not exists (select 1 from public.books where title = 'Court Reports — Selected Judgments');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Judicial Examination — English & Essay Guide', 'KLR Editorial', c.id, 2850, null, 22, false, 'demo:judicial-english', 'English and essay preparation for judicial examination candidates. Demo book — Admin can edit or replace it with a real title.', false, false, true, true
from public.categories c where c.name = 'Judicial Examination Preparation'
and not exists (select 1 from public.books where title = 'Judicial Examination — English & Essay Guide');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Judicial Examination — Law Subjects Handbook', 'KLR Editorial', c.id, 3650, 4200, 19, false, 'demo:judicial-subjects', 'A handbook of law subjects for judicial examination preparation. Demo book — Admin can edit or replace it with a real title.', true, false, true, true
from public.categories c where c.name = 'Judicial Examination Preparation'
and not exists (select 1 from public.books where title = 'Judicial Examination — Law Subjects Handbook');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Judicial Examination — Interview & Viva Preparation', 'KLR Editorial', c.id, 2650, null, 14, false, 'demo:judicial-interview', 'Interview and viva preparation for judicial examination candidates. Demo book — Admin can edit or replace it with a real title.', false, true, true, true
from public.categories c where c.name = 'Judicial Examination Preparation'
and not exists (select 1 from public.books where title = 'Judicial Examination — Interview & Viva Preparation');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Foundations of Civil Law', 'KLR Editorial', c.id, 4750, null, 10, false, 'demo:foundations-civil', 'Foundations of civil law from the extensive KLR collection. Demo book — Admin can edit or replace it with a real title.', false, false, true, true
from public.categories c where c.name = 'Extensive Collection of Law Books'
and not exists (select 1 from public.books where title = 'Foundations of Civil Law');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Principles of Criminal Justice', 'KLR Editorial', c.id, 5150, 5850, 6, false, 'demo:criminal-justice', 'Principles of criminal justice, published for legal professionals. Demo book — Admin can edit or replace it with a real title.', true, false, true, true
from public.categories c where c.name = 'Extensive Collection of Law Books'
and not exists (select 1 from public.books where title = 'Principles of Criminal Justice');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'The Law Library — Reference Collection', 'KLR Editorial', c.id, 6450, null, 5, false, 'demo:law-library', 'A reference collection for the law library, gathered since 1982. Demo book — Admin can edit or replace it with a real title.', false, false, true, true
from public.categories c where c.name = 'Extensive Collection of Law Books'
and not exists (select 1 from public.books where title = 'The Law Library — Reference Collection');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Legal Drafting — Forms & Precedents', 'KLR Editorial', c.id, 4250, null, 11, false, 'demo:legal-drafting-forms', 'Legal drafting forms and precedents for everyday practice. Demo book — Admin can edit or replace it with a real title.', false, false, true, true
from public.categories c where c.name = 'Comprehensive Legal Resources'
and not exists (select 1 from public.books where title = 'Legal Drafting — Forms & Precedents');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Advocacy & Court Practice Handbook', 'KLR Editorial', c.id, 4550, 5200, 2, false, 'demo:advocacy-handbook', 'A handbook of advocacy and court practice. Demo book — Admin can edit or replace it with a real title.', false, false, true, true
from public.categories c where c.name = 'Comprehensive Legal Resources'
and not exists (select 1 from public.books where title = 'Advocacy & Court Practice Handbook');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Legal Dictionary & Reference Guide', 'KLR Editorial', c.id, 3550, null, 16, false, 'demo:legal-dictionary', 'A legal dictionary and reference guide for chambers and study. Demo book — Admin can edit or replace it with a real title.', false, true, true, true
from public.categories c where c.name = 'Comprehensive Legal Resources'
and not exists (select 1 from public.books where title = 'Legal Dictionary & Reference Guide');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Civil Law Textbook — Student Edition', 'KLR Editorial', c.id, 2450, 2950, 30, false, 'demo:textbook-civil-law', 'A student textbook of civil law covering principles, procedure and practice. Demo book — Admin can edit or replace it with a real title.', true, false, true, true
from public.categories c where c.name = 'Textbooks'
and not exists (select 1 from public.books where title = 'Civil Law Textbook — Student Edition');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Criminal Law Textbook — Student Edition', 'KLR Editorial', c.id, 2650, null, 26, false, 'demo:textbook-criminal-law', 'A student textbook of criminal law with commentary and case notes. Demo book — Admin can edit or replace it with a real title.', false, false, true, true
from public.categories c where c.name = 'Textbooks'
and not exists (select 1 from public.books where title = 'Criminal Law Textbook — Student Edition');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Constitutional Law Textbook', 'KLR Editorial', c.id, 2850, null, 18, false, 'demo:textbook-constitutional-law', 'Constitutional law explained for students, with principles and leading concepts. Demo book — Admin can edit or replace it with a real title.', false, true, true, true
from public.categories c where c.name = 'Textbooks'
and not exists (select 1 from public.books where title = 'Constitutional Law Textbook');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Jurisprudence Textbook — Concepts & Theory', 'KLR Editorial', c.id, 2250, 2600, 15, false, 'demo:textbook-jurisprudence', 'Concepts and theory of jurisprudence for law students. Demo book — Admin can edit or replace it with a real title.', false, false, true, true
from public.categories c where c.name = 'Textbooks'
and not exists (select 1 from public.books where title = 'Jurisprudence Textbook — Concepts & Theory');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Legal Studies Textbook — Foundations', 'KLR Editorial', c.id, 1950, null, 3, false, 'demo:textbook-legal-studies', 'Foundations of legal studies for beginning students of the law. Demo book — Admin can edit or replace it with a real title.', false, false, true, true
from public.categories c where c.name = 'Textbooks'
and not exists (select 1 from public.books where title = 'Legal Studies Textbook — Foundations');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Civil Procedure — Digital eBook Edition', 'KLR Editorial', c.id, 1450, 1800, 40, false, 'demo:ebook-civil-procedure', 'The digital eBook edition of civil procedure principles and practice. Demo book — Admin can edit or replace it with a real title.', false, true, true, true
from public.categories c where c.name = 'eBooks'
and not exists (select 1 from public.books where title = 'Civil Procedure — Digital eBook Edition');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Criminal Law — Digital eBook Edition', 'KLR Editorial', c.id, 1550, null, 35, false, 'demo:ebook-criminal-law', 'The digital eBook edition of criminal law commentary and case notes. Demo book — Admin can edit or replace it with a real title.', true, false, true, true
from public.categories c where c.name = 'eBooks'
and not exists (select 1 from public.books where title = 'Criminal Law — Digital eBook Edition');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Legal Updates — Digital eBook Edition', 'KLR Editorial', c.id, 1250, null, 28, false, 'demo:ebook-legal-updates', 'Current amendments and legal updates in a digital eBook edition. Demo book — Admin can edit or replace it with a real title.', false, true, true, true
from public.categories c where c.name = 'eBooks'
and not exists (select 1 from public.books where title = 'Legal Updates — Digital eBook Edition');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Judicial Examination Preparation — eBook Edition', 'KLR Editorial', c.id, 1650, 1950, 32, false, 'demo:ebook-judicial-preparation', 'Judicial examination preparation material in a digital eBook edition. Demo book — Admin can edit or replace it with a real title.', false, false, true, true
from public.categories c where c.name = 'eBooks'
and not exists (select 1 from public.books where title = 'Judicial Examination Preparation — eBook Edition');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Law Reports Collection — eBook Edition', 'KLR Editorial', c.id, 2150, null, 20, false, 'demo:ebook-law-reports', 'A collection of law reports in a digital eBook edition. Demo book — Admin can edit or replace it with a real title.', false, false, true, true
from public.categories c where c.name = 'eBooks'
and not exists (select 1 from public.books where title = 'Law Reports Collection — eBook Edition');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Penal Code — Bare Act', 'KLR Editorial', c.id, 1850, null, 24, false, 'demo:bare-act-penal-code', 'The bare act edition of the penal code, printed for chambers and study. Demo book — Admin can edit or replace it with a real title.', true, false, true, true
from public.categories c where c.name = 'Bare Acts'
and not exists (select 1 from public.books where title = 'Penal Code — Bare Act');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Code of Civil Procedure — Bare Act', 'KLR Editorial', c.id, 1750, 2100, 21, false, 'demo:bare-act-civil-procedure-code', 'The bare act edition of the code of civil procedure. Demo book — Admin can edit or replace it with a real title.', false, false, true, true
from public.categories c where c.name = 'Bare Acts'
and not exists (select 1 from public.books where title = 'Code of Civil Procedure — Bare Act');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Evidence Act — Bare Act', 'KLR Editorial', c.id, 1450, null, 19, false, 'demo:bare-act-evidence', 'The bare act edition of the evidence act for practice and study. Demo book — Admin can edit or replace it with a real title.', false, true, true, true
from public.categories c where c.name = 'Bare Acts'
and not exists (select 1 from public.books where title = 'Evidence Act — Bare Act');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Constitution — Bare Act Edition', 'KLR Editorial', c.id, 1650, null, 27, false, 'demo:bare-act-constitution', 'The bare act edition of the constitution. Demo book — Admin can edit or replace it with a real title.', false, false, true, true
from public.categories c where c.name = 'Bare Acts'
and not exists (select 1 from public.books where title = 'Constitution — Bare Act Edition');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Contract Act — Bare Act', 'KLR Editorial', c.id, 1350, null, 2, false, 'demo:bare-act-contract', 'The bare act edition of the contract act. Demo book — Admin can edit or replace it with a real title.', false, false, true, true
from public.categories c where c.name = 'Bare Acts'
and not exists (select 1 from public.books where title = 'Contract Act — Bare Act');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Legal Dictionary — Reference Edition', 'KLR Editorial', c.id, 3950, 4500, 12, false, 'demo:reference-legal-dictionary', 'A legal dictionary reference edition for chambers, courts and libraries. Demo book — Admin can edit or replace it with a real title.', true, false, true, true
from public.categories c where c.name = 'Reference Books'
and not exists (select 1 from public.books where title = 'Legal Dictionary — Reference Edition');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Encyclopedia of Law — Reference Volume', 'KLR Editorial', c.id, 6950, null, 5, false, 'demo:reference-encyclopedia-of-law', 'An encyclopedia of law reference volume for the law library. Demo book — Admin can edit or replace it with a real title.', false, false, true, true
from public.categories c where c.name = 'Reference Books'
and not exists (select 1 from public.books where title = 'Encyclopedia of Law — Reference Volume');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Legal Maxims & Phrases — Reference Book', 'KLR Editorial', c.id, 2450, null, 14, false, 'demo:reference-legal-maxims', 'Legal maxims and phrases gathered as a reference book. Demo book — Admin can edit or replace it with a real title.', false, true, true, true
from public.categories c where c.name = 'Reference Books'
and not exists (select 1 from public.books where title = 'Legal Maxims & Phrases — Reference Book');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Citation & Legal Writing Reference', 'KLR Editorial', c.id, 2150, 2500, 16, false, 'demo:reference-citation-writing', 'A citation and legal writing reference for students and practitioners. Demo book — Admin can edit or replace it with a real title.', false, false, true, true
from public.categories c where c.name = 'Reference Books'
and not exists (select 1 from public.books where title = 'Citation & Legal Writing Reference');
insert into public.books (title, author, category_id, price, compare_at_price, stock, unlimited, image_ref, description, featured, latest, active, demo)
select 'Law Library Reference — Index & Guide', 'KLR Editorial', c.id, 3350, null, 0, false, 'demo:reference-law-library-index', 'An index and guide reference for the law library. Demo book — Admin can edit or replace it with a real title.', false, false, true, true
from public.categories c where c.name = 'Reference Books'
and not exists (select 1 from public.books where title = 'Law Library Reference — Index & Guide');
