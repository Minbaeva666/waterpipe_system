CORRECT SAVING (for clean code)

When you save an SVG file, Inkscape often includes a lot of unnecessary “junk” data. To get a clean SVG, use the “Optimized SVG” option:


Go to File > Save As…
In the dialog that opens:
Set the file name to: input.svg
In the “Save as type” dropdown, choose: Optimized SVG (\*.svg)
Click Save
A settings window for optimization will appear. Check the following options for best results:
On the "Options" tab:
\[✔] Shorten numeric values (reduces file size)
\[✔] Convert CSS attributes to XML attributes
\[✘] Collapse groups (Leave this unchecked to preserve our structure)
\[✔] Create groups for similar attributes
\[✔] Remove whitespace characters
\[✔] Remove unused attributes
\[✔] Remove empty containers
On the "SVG Output" tab:
\[✔] Remove metadata
\[✔] Remove comments
\[✔] Remove XML declaration
\[✔] Remove DOCTYPE declaration
\[✔] Remove xml:space attributes
\[✔] Add viewBox (This is very important for scaling!)
Click OK.
Final Workflow Summary
Draw your object in Inkscape.
Select it and press Ctrl+G to group.
Press Shift+Ctrl+O, enter the ID, and click Set.
Repeat for all required objects.
File > Save As… → Type: Optimized SVG → Name: input.svg
Run your script: run-converter.bat
Refresh the browser page.
Advanced Tip: XML Editor
At any time in Inkscape, press Shift+Ctrl+X to open the XML Editor and “look under the hood.”
You should see a <g> tag with your assigned ID, and inside it your shape’s tag (<rect>, <path>, etc.).
This is a great way to make sure everything is set up correctly.

Final Workflow Summary
Draw your object in Inkscape.

Select it and press Ctrl+G to group.

Press Shift+Ctrl+O, enter the ID, and click Set.

Repeat for all required objects.

File > Save As… → Type: Optimized SVG → Name: input.svg

Run your script: run-converter.bat

Refresh the browser page.



