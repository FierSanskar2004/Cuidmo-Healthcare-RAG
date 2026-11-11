let MRN = document.querySelector('input').value;;
let click = document.getElementById('button');
let results = document.getElementById('results');
let  fieldcheck = {"mrn": false ,"pname":false, "Gender":false,"Age":false,"Condition":false,"Admission Date":false,"Report type":false,"Report Date":false,"ward":false,"Admission status":false};

const checkfields = (field) =>{
    let fieldid=field.id;
    console.log(fieldid);
};

checkfields(click);



